package com.opsflow.billing;

import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.OpsFlowProperties;
import com.opsflow.shared.TenantContext;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class BillingService {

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
        Instant monthStart = YearMonth.now(ZoneOffset.UTC).atDay(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        BillingUsageRepository.UsageSnapshot snapshot = usage.snapshot(tenantId, monthStart);
        List<CheckoutHistoryItem> history = checkouts.findByTenantIdOrderByCreatedAtDesc(tenantId).stream()
                .filter(session -> "PAID".equals(session.getStatus()) || "PENDING".equals(session.getStatus()))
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
        String normalized = method == null ? "CARD" : method.toUpperCase();
        if (!normalized.equals("CARD") && !normalized.equals("PIX")) {
            throw ApiException.badRequest("Método de pagamento inválido.");
        }
        UUID tenantId = TenantContext.requireTenantId();
        List<CheckoutSession> pending = checkouts.findByTenantIdAndStatus(tenantId, "PENDING");
        for (CheckoutSession open : pending) {
            if (plan.code().equals(open.getPlanCode()) && normalized.equals(open.getMethod())) {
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
        if (!"simulated".equals(paymentProvider.id())) {
            throw ApiException.badRequest("A confirmação manual só existe no provedor simulado.");
        }
        CheckoutSession session = checkouts.findByIdAndTenantId(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
        completeCheckout(session);
        return CheckoutView.from(session);
    }

    @Transactional
    public void handleSimulatedWebhook(String payload, String signature) {
        if (!HmacSigner.matches(properties.payments().webhookSecret(), payload, signature)) {
            throw ApiException.unauthorized("Assinatura do webhook inválida.");
        }
        JsonNode node = mapper.readTree(payload);
        String eventId = text(node, "id");
        String type = text(node, "type");
        if (webhookEvents.existsByProviderAndEventId("simulated", eventId)) {
            return;
        }
        if ("checkout.paid".equals(type)) {
            UUID sessionId = UUID.fromString(text(node.path("data"), "sessionId"));
            CheckoutSession session = checkouts.findById(sessionId)
                    .orElseThrow(() -> ApiException.notFound("Checkout não encontrado."));
            completeCheckout(session);
        }
        webhookEvents.save(new WebhookEvent(UUID.randomUUID(), "simulated", eventId, type, payload, Instant.now()));
    }

    @Transactional
    public void handleStripeWebhook(String payload, String signatureHeader) {
        String secret = properties.payments().stripe().webhookSecret();
        if (secret == null || secret.isBlank()) {
            throw ApiException.unauthorized("Webhook Stripe não configurado.");
        }
        Event event;
        try {
            event = Webhook.constructEvent(payload, signatureHeader, secret);
        } catch (SignatureVerificationException ex) {
            throw ApiException.unauthorized("Assinatura do webhook Stripe inválida.");
        }
        if (webhookEvents.existsByProviderAndEventId("stripe", event.getId())) {
            return;
        }
        if ("checkout.session.completed".equals(event.getType())) {
            Session stripeSession = (Session) event.getDataObjectDeserializer().getObject().orElse(null);
            if (stripeSession != null) {
                checkouts.findByProviderSessionId(stripeSession.getId()).ifPresent(this::completeCheckout);
            }
        }
        webhookEvents.save(new WebhookEvent(
                UUID.randomUUID(), "stripe", event.getId(), event.getType(), payload, Instant.now()
        ));
    }

    private void completeCheckout(CheckoutSession session) {
        if ("PAID".equals(session.getStatus())) {
            return;
        }
        if (!"PENDING".equals(session.getStatus())) {
            throw ApiException.badRequest("Este checkout não está mais aberto.");
        }
        session.complete();
        checkouts.save(session);
        Subscription subscription = subscriptions.findByTenantId(session.getTenantId())
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
        subscription.activate(session.getPlanCode(), session.getProvider(), Instant.now().plus(30, ChronoUnit.DAYS));
        subscriptions.save(subscription);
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
