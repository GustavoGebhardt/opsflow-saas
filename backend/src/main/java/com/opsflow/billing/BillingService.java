package com.opsflow.billing;

import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.BusinessTime;
import com.opsflow.shared.OpsFlowProperties;
import com.opsflow.shared.TenantContext;
import com.stripe.exception.EventDataObjectDeserializationException;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class BillingService {

    /** Stripe expires an open checkout after 24 hours; an older one would send the customer to a dead page. */
    private static final Duration CHECKOUT_REUSE_WINDOW = Duration.ofHours(23);

    private final PlanCatalog catalog;
    private final SubscriptionRepository subscriptions;
    private final CheckoutSessionRepository checkouts;
    private final WebhookEventRepository webhookEvents;
    private final PaymentProvider paymentProvider;
    private final OpsFlowProperties properties;
    private final BillingUsageRepository usage;
    private final JsonMapper mapper;

    public BillingService(
            PlanCatalog catalog,
            SubscriptionRepository subscriptions,
            CheckoutSessionRepository checkouts,
            WebhookEventRepository webhookEvents,
            PaymentProvider paymentProvider,
            OpsFlowProperties properties,
            BillingUsageRepository usage,
            JsonMapper mapper
    ) {
        this.catalog = catalog;
        this.subscriptions = subscriptions;
        this.checkouts = checkouts;
        this.webhookEvents = webhookEvents;
        this.paymentProvider = paymentProvider;
        this.properties = properties;
        this.usage = usage;
        this.mapper = mapper;
    }

    @Transactional
    public void startStarterSubscription(UUID tenantId) {
        subscriptions.save(new Subscription(
                UUID.randomUUID(),
                tenantId,
                PlanCatalog.STARTER,
                "ACTIVE",
                "internal",
                Instant.now()
        ));
    }

    @Transactional
    public void recordPaidCheckout(UUID tenantId, String planCode, String method, Instant createdAt) {
        PlanCatalog.Plan plan = catalog.require(planCode);
        CheckoutSession session = new CheckoutSession(
                UUID.randomUUID(), tenantId, plan.code(), method, plan.priceCents(), paymentProvider.id(), createdAt
        );
        session.setProviderSessionId("sim_demo_" + session.getId());
        if ("PIX".equalsIgnoreCase(method)) {
            session.setPixCopyPaste("00020126580014BR.GOV.BCB.PIX0136DEMOCASANORTEGROWTH");
        }
        session.completeAt(createdAt.plusSeconds(180));
        checkouts.save(session);
    }

    @Transactional
    public void assignPlan(UUID tenantId, String planCode) {
        PlanCatalog.Plan plan = catalog.require(planCode);
        Subscription subscription = subscriptions.findByTenantId(tenantId)
                .orElseGet(() -> new Subscription(UUID.randomUUID(), tenantId, plan.code(), "ACTIVE", "internal", Instant.now()));
        subscription.activate(plan.code(), "internal", Instant.now().plus(30, ChronoUnit.DAYS));
        subscriptions.save(subscription);
    }

    @Transactional(readOnly = true)
    public BillingOverview overview() {
        UUID tenantId = TenantContext.requireTenantId();
        Subscription subscription = subscriptions.findByTenantId(tenantId)
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
        PlanCatalog.Plan plan = catalog.require(subscription.getPlanCode());
        Instant monthStart = BusinessTime.startOfMonth(Instant.now());
        BillingUsageRepository.UsageSnapshot snapshot = usage.snapshot(tenantId, monthStart);
        List<CheckoutHistoryItem> history = checkouts
                .findTop50ByTenantIdAndStatusInOrderByCreatedAtDesc(tenantId, List.of("PAID", "PENDING")).stream()
                .map(CheckoutHistoryItem::from)
                .toList();
        return new BillingOverview(
                plan,
                subscription.getStatus(),
                subscription.getProvider(),
                subscription.getCurrentPeriodEnd(),
                paymentProvider.id(),
                catalog.all(),
                new UsageView(
                        snapshot.products(), plan.maxProducts(),
                        snapshot.customers(), plan.maxCustomers(),
                        snapshot.ordersThisMonth(), plan.maxOrdersPerMonth(),
                        snapshot.users(), plan.maxUsers()
                ),
                history
        );
    }

    @Transactional
    public CheckoutView startCheckout(String planCode, String method) {
        Access.requireBillingAdmin();
        PlanCatalog.Plan plan = catalog.require(planCode);
        if (plan.priceCents() <= 0) {
            throw ApiException.badRequest("O plano Starter não exige pagamento.");
        }
        String normalized = method == null ? "CARD" : method.toUpperCase(Locale.ROOT);
        if (!normalized.equals("CARD") && !normalized.equals("PIX")) {
            throw ApiException.badRequest("Método de pagamento inválido.");
        }
        UUID tenantId = TenantContext.requireTenantId();
        lockSubscription(tenantId);
        Instant reusableSince = Instant.now().minus(CHECKOUT_REUSE_WINDOW);
        List<CheckoutSession> pending = checkouts.findByTenantIdAndStatus(tenantId, "PENDING");
        for (CheckoutSession open : pending) {
            if (plan.code().equals(open.getPlanCode()) && normalized.equals(open.getMethod())
                    && open.getCreatedAt().isAfter(reusableSince)) {
                return CheckoutView.from(open);
            }
        }
        pending.forEach(CheckoutSession::cancel);
        checkouts.saveAll(pending);
        CheckoutSession session = new CheckoutSession(
                UUID.randomUUID(), tenantId, plan.code(), normalized, plan.priceCents(), paymentProvider.id(), Instant.now()
        );
        String publicUrl = properties.publicUrl();
        PaymentProvider.CheckoutResult result = paymentProvider.createCheckout(new PaymentProvider.CheckoutCommand(
                session.getId().toString(),
                tenantId.toString(),
                plan.code(),
                plan.name(),
                plan.priceCents(),
                normalized,
                publicUrl + "/billing/return",
                publicUrl + "/billing"
        ));
        session.setProviderSessionId(result.providerSessionId());
        session.setCheckoutUrl(result.checkoutUrl());
        session.setPixCopyPaste(result.pixCopyPaste());
        checkouts.save(session);
        return CheckoutView.from(session);
    }

    @Transactional(readOnly = true)
    public CheckoutView getCheckout(UUID id) {
        CheckoutSession session = checkouts.findByIdAndTenantId(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
        return CheckoutView.from(session);
    }

    @Transactional
    public CheckoutView confirmSimulated(UUID id) {
        Access.requireBillingAdmin();
        requireSimulatedProvider();
        UUID tenantId = TenantContext.requireTenantId();
        Subscription subscription = lockSubscription(tenantId);
        CheckoutSession session = checkouts.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
        if ("CANCELLED".equals(session.getStatus())) {
            throw ApiException.badRequest("Este checkout não está mais aberto.");
        }
        activatePlan(session, subscription);
        return CheckoutView.from(session);
    }

    @Transactional
    public void handleSimulatedWebhook(String payload, String signature) {
        requireSimulatedProvider();
        if (!HmacSigner.matches(properties.payments().webhookSecret(), payload, signature)) {
            throw ApiException.unauthorized("Assinatura do webhook inválida.");
        }
        try {
            JsonNode node = mapper.readTree(payload);
            String type = text(node, "type");
            if (!claimEvent("simulated", text(node, "id"), type, payload)) {
                return;
            }
            if ("checkout.paid".equals(type)) {
                settlePayment(UUID.fromString(text(node.path("data"), "sessionId")));
            }
        } catch (JacksonException | IllegalArgumentException ex) {
            throw ApiException.badRequest("Webhook inválido.");
        }
    }

    @Transactional
    public void handleStripeWebhook(String payload, String signatureHeader) {
        String secret = properties.payments().stripe().webhookSecret();
        if (secret == null || secret.isBlank()) {
            throw ApiException.unauthorized("Webhook Stripe não configurado.");
        }
        if (signatureHeader == null) {
            throw ApiException.unauthorized("Assinatura do webhook Stripe inválida.");
        }
        Event event;
        try {
            event = Webhook.constructEvent(payload, signatureHeader, secret);
        } catch (SignatureVerificationException ex) {
            throw ApiException.unauthorized("Assinatura do webhook Stripe inválida.");
        }
        if (!claimEvent("stripe", event.getId(), event.getType(), payload)) {
            return;
        }
        // A delayed method such as Pix can complete the session unpaid and confirm the payment in a later event.
        if (Set.of("checkout.session.completed", "checkout.session.async_payment_succeeded").contains(event.getType())) {
            Session stripeSession = stripeSession(event);
            if ("paid".equals(stripeSession.getPaymentStatus())) {
                checkouts.findIdByProviderSessionId(stripeSession.getId()).ifPresent(this::settlePayment);
            }
        }
    }

    private void requireSimulatedProvider() {
        if (!"simulated".equals(paymentProvider.id())) {
            throw ApiException.badRequest("Esta operação só existe no provedor simulado.");
        }
    }

    private boolean claimEvent(String provider, String eventId, String type, String payload) {
        return webhookEvents.claim(UUID.randomUUID(), provider, eventId, type, payload, Instant.now()) == 1;
    }

    private static Session stripeSession(Event event) {
        EventDataObjectDeserializer data = event.getDataObjectDeserializer();
        try {
            // getObject() is empty when the Stripe account uses another API version than this SDK.
            return (Session) (data.getObject().isPresent() ? data.getObject().get() : data.deserializeUnsafe());
        } catch (EventDataObjectDeserializationException ex) {
            // Failing rolls back the claim, so Stripe delivers the event again instead of losing the payment.
            throw new IllegalStateException("Unreadable Stripe event " + event.getId(), ex);
        }
    }

    /** The provider already has the money, so this also honours a checkout the user had replaced by another. */
    private void settlePayment(UUID checkoutId) {
        UUID tenantId = checkouts.findTenantIdById(checkoutId)
                .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
        Subscription subscription = lockSubscription(tenantId);
        CheckoutSession session = checkouts.findByIdAndTenantId(checkoutId, tenantId)
                .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
        activatePlan(session, subscription);
    }

    private void activatePlan(CheckoutSession session, Subscription subscription) {
        if ("PAID".equals(session.getStatus())) {
            return;
        }
        session.complete();
        subscription.activate(session.getPlanCode(), session.getProvider(), Instant.now().plus(30, ChronoUnit.DAYS));
    }

    /** Lock first, then load the checkout: anything read earlier could already be out of date. */
    private Subscription lockSubscription(UUID tenantId) {
        return subscriptions.findForUpdate(tenantId)
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (value == null || value.asString().isBlank()) {
            throw ApiException.badRequest("Webhook incompleto.");
        }
        return value.asString();
    }

    public record BillingOverview(
            PlanCatalog.Plan plan,
            String status,
            String provider,
            Instant currentPeriodEnd,
            String activeProvider,
            java.util.List<PlanCatalog.Plan> plans,
            UsageView usage,
            List<CheckoutHistoryItem> history
    ) {}

    public record UsageView(
            long products, int maxProducts,
            long customers, int maxCustomers,
            long ordersThisMonth, int maxOrdersPerMonth,
            long users, int maxUsers
    ) {}

    public record CheckoutHistoryItem(
            UUID id,
            String planCode,
            String method,
            String status,
            long amountCents,
            String provider,
            Instant createdAt,
            Instant completedAt
    ) {
        static CheckoutHistoryItem from(CheckoutSession session) {
            return new CheckoutHistoryItem(
                    session.getId(),
                    session.getPlanCode(),
                    session.getMethod(),
                    session.getStatus(),
                    session.getAmountCents(),
                    session.getProvider(),
                    session.getCreatedAt(),
                    session.getCompletedAt()
            );
        }
    }

    public record CheckoutView(
            UUID id,
            String planCode,
            String method,
            String status,
            long amountCents,
            String provider,
            String checkoutUrl,
            String pixCopyPaste
    ) {
        static CheckoutView from(CheckoutSession session) {
            return new CheckoutView(
                    session.getId(),
                    session.getPlanCode(),
                    session.getMethod(),
                    session.getStatus(),
                    session.getAmountCents(),
                    session.getProvider(),
                    session.getCheckoutUrl(),
                    session.getPixCopyPaste()
            );
        }
    }
}
