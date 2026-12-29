package com.opsflow.billing;

import com.opsflow.shared.ApiException;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PlanCatalog {

    public static final String STARTER = "STARTER";
    public static final String GROWTH = "GROWTH";
    public static final String SCALE = "SCALE";

    public List<Plan> all() {
        return List.of(starter(), growth(), scale());
    }

    public Plan require(String code) {
        return all().stream()
                .filter(plan -> plan.code().equalsIgnoreCase(code))
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest("Plano desconhecido."));
    }

    public Plan starter() {
        return new Plan(STARTER, "Starter", 0, 50, 80, 150, 3,
                "Para quem está saindo da planilha.");
    }

    public Plan growth() {
        return new Plan(GROWTH, "Growth", 14900, 400, 800, 2000, 12,
                "Operação diária de um time pequeno.");
    }

    public Plan scale() {
        return new Plan(SCALE, "Scale", 34900, 5000, 8000, 20000, 40,
                "Distribuidora com vários operadores.");
    }

    public record Plan(
            String code,
            String name,
            long priceCents,
            int maxProducts,
            int maxCustomers,
            int maxOrdersPerMonth,
            int maxUsers,
            String summary
    ) {}
}
