package com.opsflow.billing;

public interface PaymentProvider {

    String id();

    CheckoutResult createCheckout(CheckoutCommand command);

    record CheckoutCommand(
            String sessionId,
            String tenantId,
            String planCode,
            String planName,
            long amountCents,
            String method,
            String successUrl,
            String cancelUrl
    ) {}

    record CheckoutResult(String providerSessionId, String checkoutUrl, String pixCopyPaste) {}
}
