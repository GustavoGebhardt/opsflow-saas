package com.opsflow;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class ConcurrencyTest extends AbstractIntegrationTest {

    @Test
    void confirmingTheSameOrderTwiceAtOnceConsumesStockOnce() throws Exception {
        String token = signup("Confirma Junto");
        String product = createProduct(token, "RACE-1", 10);
        String order = createOrder(token, createCustomer(token, "Cliente"), List.of(product), 2);

        List<Integer> statuses = together(6, i -> call(HttpMethod.POST, token, "/api/orders/" + order + "/confirm", null));

        assertThat(statuses).containsOnly(200, 400).containsOnlyOnce(200);
        assertThat(stockOf(token, product)).isEqualTo(8);
    }

    @Test
    void simultaneousMovementsNeverLoseAnUpdateNorGoNegative() throws Exception {
        String token = signup("Movimento Junto");
        String product = createProduct(token, "RACE-2", 10);

        List<Integer> statuses = together(12, i -> call(HttpMethod.POST, token, "/api/products/" + product + "/movements",
                Map.of("type", "OUT", "quantity", 1)));

        assertThat(statuses).filteredOn(status -> status == 200).hasSize(10);
        assertThat(statuses).filteredOn(status -> status == 400).hasSize(2);
        assertThat(stockOf(token, product)).isZero();
    }

    @Test
    void editingAProductDoesNotOverwriteASimultaneousMovement() throws Exception {
        String token = signup("Edita Junto");
        String product = createProduct(token, "RACE-3", 0);

        together(20, i -> i % 2 == 0
                ? call(HttpMethod.POST, token, "/api/products/" + product + "/movements", Map.of("type", "IN", "quantity", 1))
                : call(HttpMethod.PUT, token, "/api/products/" + product, Map.of(
                        "sku", "RACE-3", "name", "Nome " + i, "unit", "Unidade", "priceCents", 100, "lowStockThreshold", 1)));

        assertThat(stockOf(token, product)).isEqualTo(10);
    }

    @Test
    void ordersSharingProductsInOppositeOrderDoNotDeadlock() throws Exception {
        String token = signup("Trava Cruzada");
        String a = createProduct(token, "RACE-A", 100);
        String b = createProduct(token, "RACE-B", 100);
        String customer = createCustomer(token, "Cliente");
        List<String> orders = IntStream.range(0, 10)
                .mapToObj(i -> createOrder(token, customer, i % 2 == 0 ? List.of(a, b) : List.of(b, a), 1))
                .toList();

        List<Integer> statuses = together(orders.size(),
                i -> call(HttpMethod.POST, token, "/api/orders/" + orders.get(i) + "/confirm", null));

        assertThat(statuses).containsOnly(200);
        assertThat(stockOf(token, a)).isEqualTo(90);
        assertThat(stockOf(token, b)).isEqualTo(90);
    }

    @Test
    void ordersCreatedAtOnceGetDistinctNumbers() throws Exception {
        String token = signup("Numera Junto");
        String product = createProduct(token, "RACE-4", 10);
        String customer = createCustomer(token, "Cliente");

        List<Integer> statuses = together(8,
                i -> call(HttpMethod.POST, token, "/api/orders", orderBody(customer, List.of(product), 1)));

        assertThat(statuses).containsOnly(201);
        JsonNode orders = get(token, "/api/orders", 200).get("content");
        assertThat(orders.valueStream().map(order -> order.get("number").asString()).collect(Collectors.toSet()))
                .hasSize(8);
    }

    @Test
    void simultaneousInvitesRespectThePlanLimit() throws Exception {
        String token = signup("Convida Junto");

        List<Integer> statuses = together(6,
                i -> call(HttpMethod.POST, token, "/api/users", inviteBody(uniqueEmail(), "OPERATOR")));

        // Starter allows 3 users and the owner is one of them.
        assertThat(statuses).filteredOn(status -> status == 201).hasSize(2);
        assertThat(statuses).filteredOn(status -> status == 402).hasSize(4);
    }

    @Test
    void simultaneousSignupsWithTheSameEmailCreateOneAccount() throws Exception {
        String email = uniqueEmail();

        List<Integer> statuses = together(5, i -> call(HttpMethod.POST, null, "/api/auth/signup",
                signupBody("Empresa " + i + " " + email, "Pessoa", email)));

        assertThat(statuses).containsOnly(200, 409).containsOnlyOnce(200);
        login(email);
    }
}
