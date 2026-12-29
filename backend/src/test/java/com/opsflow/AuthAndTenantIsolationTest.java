package com.opsflow;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.client.RestTestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@AutoConfigureRestTestClient
class AuthAndTenantIsolationTest extends AbstractIntegrationTest {

    @Autowired
    RestTestClient client;

    @Autowired
    JsonMapper mapper;

    @Test
    void signupLoginAndKeepsTenantsIsolated() {
        String tokenA = signup("Aurora Comercio", "Lia Prado", "lia+" + UUID.randomUUID() + "@aurora.demo");
        String tokenB = signup("Norte Atacado", "Caio Reis", "caio+" + UUID.randomUUID() + "@norte.demo");

        JsonNode productA = post(tokenA, "/api/products", Map.of(
                "sku", "ISO-001",
                "name", "Produto da Aurora",
                "unit", "Unidade",
                "priceCents", 1500,
                "costCents", 800,
                "lowStockThreshold", 2,
                "initialStock", 10
        ), 201);

        JsonNode listedB = get(tokenB, "/api/products?q=Aurora", 200);
        assertThat(listedB.get("totalElements").asLong()).isZero();

        client.get().uri("/api/products/" + productA.get("id").asString())
                .header("Authorization", "Bearer " + tokenB)
                .exchange()
                .expectStatus().isNotFound();

        JsonNode me = get(tokenA, "/api/auth/me", 200);
        assertThat(me.get("companyName").asString()).isEqualTo("Aurora Comercio");
        assertThat(me.get("role").asString()).isEqualTo("OWNER");
    }

    @Test
    void viewerCannotCreateProduct() {
        String ownerToken = signup("Casa Viewer", "Owner Viewer", "owner+" + UUID.randomUUID() + "@viewer.demo");
        post(ownerToken, "/api/users", Map.of(
                "name", "Leitor",
                "email", "leitor+" + UUID.randomUUID() + "@viewer.demo",
                "password", "SenhaForte1",
                "role", "VIEWER"
        ), 201);

        // Viewer created above uses a unique email; login with the invited credentials via a second invite we control.
        String viewerEmail = "somente.leitura+" + UUID.randomUUID() + "@viewer.demo";
        post(ownerToken, "/api/users", Map.of(
                "name", "Somente Leitura",
                "email", viewerEmail,
                "password", "SenhaForte1",
                "role", "VIEWER"
        ), 201);
        String viewerToken = login(viewerEmail, "SenhaForte1");

        client.post().uri("/api/products")
                .header("Authorization", "Bearer " + viewerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "sku", "NOPE-1",
                        "name", "Bloqueado",
                        "unit", "Unidade",
                        "priceCents", 100,
                        "lowStockThreshold", 1
                ))
                .exchange()
                .expectStatus().isForbidden();
    }

    @Test
    void confirmingOrderDecrementsStockAndCancelRestoresIt() {
        String token = signup("Estoque Flow", "Nina Lopes", "nina+" + UUID.randomUUID() + "@estoque.demo");
        JsonNode product = post(token, "/api/products", Map.of(
                "sku", "STK-001",
                "name", "Item de estoque",
                "unit", "Unidade",
                "priceCents", 2000,
                "lowStockThreshold", 1,
                "initialStock", 5
        ), 201);
        JsonNode customer = post(token, "/api/customers", Map.of(
                "name", "Cliente Teste",
                "email", "cliente@teste.demo",
                "city", "São Paulo",
                "state", "SP"
        ), 201);
        JsonNode order = post(token, "/api/orders", Map.of(
                "customerId", customer.get("id").asString(),
                "items", java.util.List.of(Map.of("productId", product.get("id").asString(), "quantity", 2))
        ), 201);

        post(token, "/api/orders/" + order.get("id").asString() + "/confirm", Map.of(), 200);
        JsonNode afterConfirm = get(token, "/api/products/" + product.get("id").asString(), 200);
        assertThat(afterConfirm.get("stockQuantity").asInt()).isEqualTo(3);

        post(token, "/api/orders/" + order.get("id").asString() + "/cancel", Map.of(), 200);
        JsonNode afterCancel = get(token, "/api/products/" + product.get("id").asString(), 200);
        assertThat(afterCancel.get("stockQuantity").asInt()).isEqualTo(5);
    }

    @Test
    void dashboardAlertsAndCsvExportIncludeLowStockProducts() {
        String token = signup("Alerta Demo", "Rita Campos", "rita+" + UUID.randomUUID() + "@alerta.demo");
        post(token, "/api/products", Map.of(
                "sku", "LOW-001",
                "name", "Item abaixo do limite",
                "unit", "Unidade",
                "priceCents", 900,
                "lowStockThreshold", 5,
                "initialStock", 2
        ), 201);

        JsonNode dashboard = get(token, "/api/dashboard", 200);
        assertThat(dashboard.get("lowStockCount").asLong()).isEqualTo(1);
        assertThat(dashboard.get("lowStock")).hasSize(1);
        assertThat(dashboard.get("lowStock").get(0).get("sku").asString()).isEqualTo("LOW-001");

        JsonNode exported = post(token, "/api/products/export", Map.of(), 200);
        assertThat(exported.get("sizeBytes").asLong()).isGreaterThan(40);

        byte[] csv = client.get().uri("/api/files?key=" + exported.get("key").asString())
                .header("Authorization", "Bearer " + token)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .returnResult()
                .getResponseBody();
        assertThat(new String(csv == null ? new byte[0] : csv)).contains("LOW-001");
    }

    @Test
    void simulatedWebhookIsSignedAndIdempotent() {
        String token = signup("Billing Demo", "Paulo Reis", "paulo+" + UUID.randomUUID() + "@billing.demo");
        JsonNode checkout = post(token, "/api/billing/checkout", Map.of("planCode", "GROWTH", "method", "PIX"), 201);
        JsonNode reused = post(token, "/api/billing/checkout", Map.of("planCode", "GROWTH", "method", "PIX"), 201);
        assertThat(reused.get("id").asString()).isEqualTo(checkout.get("id").asString());
        JsonNode replaced = post(token, "/api/billing/checkout", Map.of("planCode", "SCALE", "method", "PIX"), 201);
        assertThat(replaced.get("id").asString()).isNotEqualTo(checkout.get("id").asString());
        JsonNode pendingHistory = get(token, "/api/billing", 200).get("history");
        assertThat(pendingHistory).hasSize(1);
        assertThat(pendingHistory.get(0).get("planCode").asString()).isEqualTo("SCALE");
        assertThat(pendingHistory.get(0).get("status").asString()).isEqualTo("PENDING");
        checkout = post(token, "/api/billing/checkout", Map.of("planCode", "GROWTH", "method", "PIX"), 201);
        assertThat(checkout.get("pixCopyPaste").asString()).contains("PIX");

        String payload = """
                {"id":"evt_demo_1","type":"checkout.paid","data":{"sessionId":"%s"}}
                """.formatted(checkout.get("id").asString()).trim();
        String signature = com.opsflow.billing.HmacSigner.sign("test-webhook-secret", payload);

        client.post().uri("/api/billing/webhooks/simulated")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-OpsFlow-Signature", "deadbeef")
                .body(payload)
                .exchange()
                .expectStatus().isUnauthorized();

        client.post().uri("/api/billing/webhooks/simulated")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-OpsFlow-Signature", signature)
                .body(payload)
                .exchange()
                .expectStatus().isOk();

        client.post().uri("/api/billing/webhooks/simulated")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-OpsFlow-Signature", signature)
                .body(payload)
                .exchange()
                .expectStatus().isOk();

        JsonNode billing = get(token, "/api/billing", 200);
        assertThat(billing.get("plan").get("code").asString()).isEqualTo("GROWTH");
        assertThat(billing.get("usage").get("maxProducts").asInt()).isEqualTo(400);
        assertThat(billing.get("history")).isNotEmpty();
        assertThat(billing.get("history").get(0).get("status").asString()).isEqualTo("PAID");
    }

    private String signup(String company, String name, String email) {
        JsonNode body = post(null, "/api/auth/signup", Map.of(
                "companyName", company,
                "name", name,
                "email", email,
                "password", "SenhaForte1"
        ), 200);
        return body.get("token").asString();
    }

    private String login(String email, String password) {
        JsonNode body = post(null, "/api/auth/login", Map.of("email", email, "password", password), 200);
        return body.get("token").asString();
    }

    private JsonNode get(String token, String path, int status) {
        var spec = client.get().uri(path);
        if (token != null) {
            spec = spec.header("Authorization", "Bearer " + token);
        }
        byte[] bytes = spec.exchange()
                .expectStatus().isEqualTo(status)
                .expectBody()
                .returnResult()
                .getResponseBody();
        return mapper.readTree(bytes == null ? new byte[0] : bytes);
    }

    private JsonNode post(String token, String path, Object body, int status) {
        var spec = client.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body);
        if (token != null) {
            spec = spec.header("Authorization", "Bearer " + token);
        }
        var result = spec.exchange()
                .expectStatus().isEqualTo(status)
                .expectBody()
                .returnResult();
        byte[] bytes = result.getResponseBody();
        if (bytes == null || bytes.length == 0) {
            return mapper.createObjectNode();
        }
        return mapper.readTree(bytes);
    }
}
