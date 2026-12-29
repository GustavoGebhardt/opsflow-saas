package com.opsflow.billing;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "opsflow.payments.provider", havingValue = "simulated", matchIfMissing = true)
public class SimulatedPaymentProvider implements PaymentProvider {

    @Override
    public String id() {
        return "simulated";
    }

    @Override
    public CheckoutResult createCheckout(CheckoutCommand command) {
        String providerSessionId = "sim_" + UUID.randomUUID();
        if ("PIX".equalsIgnoreCase(command.method())) {
            String pix = pixPayload(command.sessionId(), command.amountCents());
            return new CheckoutResult(providerSessionId, null, pix);
        }
        String url = command.successUrl() + (command.successUrl().contains("?") ? "&" : "?")
                + "session=" + command.sessionId() + "&sandbox=1";
        return new CheckoutResult(providerSessionId, url, null);
    }

    private String pixPayload(String sessionId, long amountCents) {
        String amount = String.format("%d.%02d", amountCents / 100, amountCents % 100);
        String raw = "00020126580014BR.GOV.BCB.PIX0136" + sessionId.replace("-", "")
                + "52040000530398654" + String.format("%02d", amount.length()) + amount
                + "5802BR5913OPSFLOW DEMO6009SAO PAULO62070503***6304DEMO";
        return raw.length() > 500 ? raw.substring(0, 500) : raw;
    }
}
