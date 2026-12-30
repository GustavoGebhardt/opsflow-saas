package com.opsflow;

import com.stripe.net.Webhook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Signs events locally with a test secret. Nothing here calls Stripe. */
@TestPropertySource(properties = {
        "opsflow.payments.provider=stripe",
        "opsflow.payments.stripe.secret-key=sk_test_unused",
        "opsflow.payments.stripe.webhook-secret=" + StripeWebhookTest.SECRET
})
class StripeWebhookTest extends AbstractIntegrationTest {

    static final String SECRET = "whsec_test";

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void anUnpaidCompletedSessionWaitsForThePaymentEvent() throws Exception {
        String token = signup("Stripe Pix");
        String session = openCheckout(token);

        assertThat(deliver("checkout.session.completed", session, "unpaid")).isEqualTo(200);
        assertThat(planOf(token)).isEqualTo("STARTER");

        assertThat(deliver("checkout.session.async_payment_succeeded", session, "paid")).isEqualTo(200);
        assertThat(planOf(token)).isEqualTo("GROWTH");
    }

    @Test
    void aPaidSessionActivatesThePlanEvenWhenTheAccountUsesAnotherApiVersion() throws Exception {
        String token = signup("Stripe Cartao");
        String session = openCheckout(token);

        assertThat(deliver("checkout.session.completed", session, "paid")).isEqualTo(200);

        assertThat(planOf(token)).isEqualTo("GROWTH");
    }

    @Test
    void unsignedOrGarbledCallsAreUnauthorized() {
        assertThat(send("{}", null)).isEqualTo(401);
        assertThat(send("not json", "t=1,v1=00")).isEqualTo(401);
    }

    @Test
    void theSimulatedWebhookIsClosedWhenStripeIsActive() {
        String payload = "{\"id\":\"evt_x\",\"type\":\"noop\"}";
        client.post().uri("/api/billing/webhooks/simulated")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-OpsFlow-Signature", com.opsflow.billing.HmacSigner.sign("test-webhook-secret", payload))
                .body(payload)
                .exchange()
                .expectStatus().isBadRequest();
    }

    private String openCheckout(String token) {
        String tenantId = get(token, "/api/auth/me", 200).get("tenantId").asString();
        String providerSession = "cs_test_" + UUID.randomUUID();
        jdbc.update("""
                insert into checkout_sessions
                    (id, tenant_id, plan_code, method, status, amount_cents, provider, provider_session_id, created_at)
                values (?, ?, 'GROWTH', 'PIX', 'PENDING', 14900, 'stripe', ?, ?)
                """, UUID.randomUUID(), UUID.fromString(tenantId), providerSession, Timestamp.from(Instant.now()));
        return providerSession;
    }

    private String planOf(String token) {
        return get(token, "/api/billing", 200).get("plan").get("code").asString();
    }

    private int deliver(String type, String session, String paymentStatus) throws Exception {
        String payload = """
                {"id":"evt_%s","object":"event","api_version":"2020-08-27","type":"%s",
                 "data":{"object":{"id":"%s","object":"checkout.session","payment_status":"%s"}}}"""
                .formatted(UUID.randomUUID(), type, session, paymentStatus);
        return send(payload, Webhook.Signature.generateSignatureHeader(payload, SECRET));
    }

    private int send(String payload, String signature) {
        var spec = client.post().uri("/api/billing/webhooks/stripe").contentType(MediaType.APPLICATION_JSON).body(payload);
        if (signature != null) {
            spec.header("Stripe-Signature", signature);
        }
        return spec.exchange().expectBody().returnResult().getStatus().value();
    }
}
