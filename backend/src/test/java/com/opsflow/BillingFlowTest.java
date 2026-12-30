package com.opsflow;

import com.opsflow.billing.HmacSigner;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class BillingFlowTest extends AbstractIntegrationTest {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void aPaymentForAReplacedCheckoutStillActivatesThePlan() {
        String token = signup("Pagou Antigo");
        String growth = checkout(token, "GROWTH");
        checkout(token, "SCALE");
        post(token, "/api/billing/checkout/" + growth + "/confirm", null, 400);

        assertThat(paidWebhook("evt_" + UUID.randomUUID(), growth).status()).isEqualTo(200);

        JsonNode billing = get(token, "/api/billing", 200);
        assertThat(billing.get("plan").get("code").asString()).isEqualTo("GROWTH");
    }

    @Test
    void simultaneousDeliveriesOfOneEventAreProcessedOnce() throws Exception {
        String token = signup("Webhook Junto");
        String session = checkout(token, "GROWTH");
        String eventId = "evt_" + UUID.randomUUID();

        List<Integer> statuses = together(6, i -> paidWebhook(eventId, session));

        assertThat(statuses).containsOnly(200);
        assertThat(jdbc.queryForObject("select count(*) from webhook_events where event_id = ?", Long.class, eventId))
                .isEqualTo(1);
    }

    @Test
    void simultaneousCheckoutsShareOneOpenSession() throws Exception {
        String token = signup("Clique Duplo");

        List<Integer> statuses = together(5, i -> call(HttpMethod.POST, token, "/api/billing/checkout",
                Map.of("planCode", "GROWTH", "method", "CARD")));

        assertThat(statuses).containsOnly(201);
        assertThat(get(token, "/api/billing", 200).get("history")).hasSize(1);
    }

    @Test
    void anExpiredCheckoutIsNotReused() {
        String token = signup("Checkout Velho");
        String old = checkout(token, "GROWTH");
        jdbc.update("update checkout_sessions set created_at = ? where id = ?",
                Timestamp.from(Instant.now().minus(Duration.ofHours(25))), UUID.fromString(old));

        assertThat(checkout(token, "GROWTH")).isNotEqualTo(old);
        assertThat(get(token, "/api/billing/checkout/" + old, 200).get("status").asString()).isEqualTo("CANCELLED");
    }

    @Test
    void aFailedEventIsNotRecordedAsProcessed() {
        String eventId = "evt_" + UUID.randomUUID();

        assertThat(paidWebhook(eventId, UUID.randomUUID().toString()).status()).isEqualTo(404);
        assertThat(paidWebhook(eventId, "not-a-uuid").status()).isEqualTo(400);

        assertThat(jdbc.queryForObject("select count(*) from webhook_events where event_id = ?", Long.class, eventId))
                .isZero();
    }

    private String checkout(String token, String plan) {
        return post(token, "/api/billing/checkout", Map.of("planCode", plan, "method", "PIX"), 201).get("id").asString();
    }

    private Response paidWebhook(String eventId, String sessionId) {
        String payload = """
                {"id":"%s","type":"checkout.paid","data":{"sessionId":"%s"}}""".formatted(eventId, sessionId);
        var result = client.post().uri("/api/billing/webhooks/simulated")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-OpsFlow-Signature", HmacSigner.sign("test-webhook-secret", payload))
                .body(payload)
                .exchange()
                .expectBody()
                .returnResult();
        return new Response(result.getStatus().value(), null);
    }
}
