package com.opsflow;

import com.opsflow.shared.BusinessTime;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class OperationsFlowTest extends AbstractIntegrationTest {

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    EntityManagerFactory entityManagerFactory;

    @Test
    void editingADraftOrderCanChangeItsCustomer() {
        String token = signup("Troca Cliente");
        String product = createProduct(token, "EDIT-1", 5);
        String order = createOrder(token, createCustomer(token, "Primeiro"), List.of(product), 1);
        String second = createCustomer(token, "Segundo");

        assertThat(call(HttpMethod.PUT, token, "/api/orders/" + order, orderBody(second, List.of(product), 3)).status())
                .isEqualTo(200);

        JsonNode saved = get(token, "/api/orders/" + order, 200);
        assertThat(saved.get("customerId").asString()).isEqualTo(second);
        assertThat(saved.get("customerName").asString()).isEqualTo("Segundo");
        assertThat(saved.get("totalCents").asLong()).isEqualTo(6000);
    }

    @Test
    void orderListQueryCountDoesNotGrowWithThePage() {
        String token = signup("Lista Pedidos");
        String product = createProduct(token, "LIST-1", 5);
        for (int i = 0; i < 6; i++) {
            createOrder(token, createCustomer(token, "Cliente " + i), List.of(product), 1);
        }

        assertThat(statementsFor(token, "/api/orders?size=6")).isEqualTo(statementsFor(token, "/api/orders?size=2"));
    }

    private long statementsFor(String token, String path) {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        statistics.clear();
        get(token, path, 200);
        return statistics.getPrepareStatementCount();
    }

    @Test
    void dashboardPutsLateEveningSalesOnTheLocalDay() {
        String token = signup("Fuso Horario");
        String product = createProduct(token, "TZ-1", 5);
        String order = createOrder(token, createCustomer(token, "Cliente"), List.of(product), 1);
        post(token, "/api/orders/" + order + "/confirm", Map.of(), 200);
        // 22:30 in Sao Paulo is already the next day in UTC.
        LocalDate day = BusinessTime.dayOf(Instant.now()).minusDays(2);
        Instant lateEvening = BusinessTime.startOfDay(day.plusDays(1)).minusSeconds(90 * 60);
        jdbc.update("update orders set created_at = ? where id = ?", Timestamp.from(lateEvening), UUID.fromString(order));

        JsonNode dashboard = get(token, "/api/dashboard", 200);

        assertThat(dashboard.get("orders30d").asLong()).isEqualTo(1);
        assertThat(dashboard.get("trend")).hasSize(14);
        assertThat(dashboard.get("trend").valueStream().filter(point -> point.get("orders").asLong() == 1)
                .map(point -> point.get("date").asString())).containsExactly(day.toString());
    }

    @Test
    void lowStockFilterIgnoresInactiveProducts() {
        String token = signup("Inativos");
        String product = createProduct(token, "OFF-1", 0);
        assertThat(get(token, "/api/products?lowStock=true", 200).get("totalElements").asLong()).isEqualTo(1);

        call(HttpMethod.PUT, token, "/api/products/" + product, Map.of(
                "sku", "OFF-1", "name", "Fora de linha", "unit", "Unidade", "priceCents", 100,
                "lowStockThreshold", 1, "active", false));

        assertThat(get(token, "/api/products?lowStock=true", 200).get("totalElements").asLong()).isZero();
    }

    @Test
    void exportingTwiceInTheSameSecondWorks() {
        String token = signup("Exporta Rapido");
        createProduct(token, "CSV-1", 5);
        String first = post(token, "/api/products/export", Map.of(), 200).get("key").asString();
        String second = post(token, "/api/products/export", Map.of(), 200).get("key").asString();
        assertThat(second).isNotEqualTo(first);
    }

    @Test
    void outOfRangeInputIsRejectedAsBadRequest() {
        String token = signup("Entrada Ruim");
        get(token, "/api/products?page=-1", 400);
        get(token, "/api/orders?size=0", 400);
        get(token, "/api/customers/not-a-uuid", 400);
        post(token, "/api/customers", Map.of("name", "Email longo", "email", "a@" + "b".repeat(60) + "."
                + "c".repeat(60) + "." + "d".repeat(60) + ".demo"), 400);
        post(token, "/api/products", Map.of("sku", "BIG", "name", "Caro demais", "unit", "Unidade",
                "priceCents", Long.MAX_VALUE, "lowStockThreshold", 1), 400);
        get(token, "/api/nao-existe", 404);
        assertThat(call(HttpMethod.DELETE, token, "/api/products", null).status()).isEqualTo(405);
    }
}
