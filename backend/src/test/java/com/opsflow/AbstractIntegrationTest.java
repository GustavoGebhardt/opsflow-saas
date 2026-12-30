package com.opsflow;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.IntFunction;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureRestTestClient
@Import(AbstractIntegrationTest.Database.class)
public abstract class AbstractIntegrationTest {

    protected static final String PASSWORD = "SenhaForte1";

    /** A bean, not a static @Container: it must live as long as the Spring context shared by the test classes. */
    @TestConfiguration(proxyBeanMethods = false)
    static class Database {
        @Bean
        @ServiceConnection
        PostgreSQLContainer postgres() {
            return new PostgreSQLContainer("postgres:16-alpine");
        }
    }

    @Autowired
    protected RestTestClient client;

    @Autowired
    protected JsonMapper mapper;

    protected record Response(int status, JsonNode body) {}

    protected Response call(HttpMethod method, String token, String path, Object body) {
        var spec = client.method(method).uri(path);
        if (token != null) {
            spec.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            spec.contentType(MediaType.APPLICATION_JSON).body(body);
        }
        var result = spec.exchange().expectBody().returnResult();
        byte[] bytes = result.getResponseBody();
        JsonNode json = bytes == null || bytes.length == 0 ? mapper.createObjectNode() : mapper.readTree(bytes);
        return new Response(result.getStatus().value(), json);
    }

    protected JsonNode get(String token, String path, int status) {
        return expect(call(HttpMethod.GET, token, path, null), status);
    }

    protected JsonNode post(String token, String path, Object body, int status) {
        return expect(call(HttpMethod.POST, token, path, body), status);
    }

    private static JsonNode expect(Response response, int status) {
        assertThat(response.status()).as("response body: %s", response.body()).isEqualTo(status);
        return response.body();
    }

    /** Fires the calls at the same instant and returns their status codes. */
    protected List<Integer> together(int calls, IntFunction<Response> call) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Integer>> pending = new ArrayList<>();
            for (int i = 0; i < calls; i++) {
                int index = i;
                pending.add(executor.submit(() -> {
                    start.await();
                    return call.apply(index).status();
                }));
            }
            start.countDown();
            List<Integer> statuses = new ArrayList<>();
            for (Future<Integer> future : pending) {
                statuses.add(future.get());
            }
            return statuses;
        }
    }

    protected static String uniqueEmail() {
        return "user+" + UUID.randomUUID() + "@teste.demo";
    }

    protected String signup(String company) {
        return signup(company, "Pessoa Teste", uniqueEmail());
    }

    protected String signup(String company, String name, String email) {
        return post(null, "/api/auth/signup", signupBody(company, name, email), 200).get("token").asString();
    }

    protected static Map<String, String> signupBody(String company, String name, String email) {
        return Map.of("companyName", company, "name", name, "email", email, "password", PASSWORD);
    }

    protected String login(String email) {
        return post(null, "/api/auth/login", Map.of("email", email, "password", PASSWORD), 200).get("token").asString();
    }

    protected JsonNode invite(String token, String email, String role) {
        return post(token, "/api/users", inviteBody(email, role), 201);
    }

    protected static Map<String, String> inviteBody(String email, String role) {
        return Map.of("name", "Convidado", "email", email, "password", PASSWORD, "role", role);
    }

    protected String createProduct(String token, String sku, int stock) {
        return post(token, "/api/products", Map.of(
                "sku", sku, "name", "Produto " + sku, "unit", "Unidade",
                "priceCents", 2000, "lowStockThreshold", 1, "initialStock", stock
        ), 201).get("id").asString();
    }

    protected String createCustomer(String token, String name) {
        return post(token, "/api/customers", Map.of("name", name), 201).get("id").asString();
    }

    protected static Map<String, Object> orderBody(String customerId, List<String> productIds, int quantity) {
        return Map.of(
                "customerId", customerId,
                "items", productIds.stream().map(id -> Map.of("productId", id, "quantity", quantity)).toList()
        );
    }

    protected String createOrder(String token, String customerId, List<String> productIds, int quantity) {
        return post(token, "/api/orders", orderBody(customerId, productIds, quantity), 201).get("id").asString();
    }

    protected int stockOf(String token, String productId) {
        return get(token, "/api/products/" + productId, 200).get("stockQuantity").asInt();
    }
}
