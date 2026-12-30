package com.opsflow.billing;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.OpsFlowProperties;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.checkout.Session;
import com.stripe.param.checkout.SessionCreateParams;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "opsflow.payments.provider", havingValue = "stripe")
public class StripePaymentProvider implements PaymentProvider {

    private static final Logger log = LoggerFactory.getLogger(StripePaymentProvider.class);

    public StripePaymentProvider(OpsFlowProperties properties) {
        String key = properties.payments().stripe().secretKey();
        if (key == null || key.isBlank()) {
            throw new IllegalStateException("STRIPE_SECRET_KEY is required when OPSFLOW_PAYMENT_PROVIDER=stripe");
        }
        Stripe.apiKey = key;
    }

    @Override
    public String id() {
        return "stripe";
    }

    @Override
    public CheckoutResult createCheckout(CheckoutCommand command) {
        try {
            SessionCreateParams.Builder builder = SessionCreateParams.builder()
                    .setMode(SessionCreateParams.Mode.PAYMENT)
                    .setSuccessUrl(command.successUrl() + "?session=" + command.sessionId())
                    .setCancelUrl(command.cancelUrl())
                    .putMetadata("sessionId", command.sessionId())
                    .putMetadata("tenantId", command.tenantId())
                    .putMetadata("planCode", command.planCode())
                    .addLineItem(SessionCreateParams.LineItem.builder()
                            .setQuantity(1L)
                            .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                                    .setCurrency("brl")
                                    .setUnitAmount(command.amountCents())
                                    .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                            .setName("OpsFlow " + command.planName())
                                            .build())
                                    .build())
                            .build());
            if ("PIX".equalsIgnoreCase(command.method())) {
                builder.addAllowedPaymentMethodType(SessionCreateParams.AllowedPaymentMethodType.PIX);
            } else {
                builder.addAllowedPaymentMethodType(SessionCreateParams.AllowedPaymentMethodType.CARD);
            }
            Session session = Session.create(builder.build());
            return new CheckoutResult(session.getId(), session.getUrl(), null);
        } catch (StripeException ex) {
            log.error("Stripe checkout creation failed", ex);
            throw ApiException.badRequest("Não foi possível iniciar o checkout. Tente novamente em instantes.");
        }
    }
}
