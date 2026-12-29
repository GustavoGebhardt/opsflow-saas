package com.opsflow.billing;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class PlanLimits {

    private final SubscriptionRepository subscriptions;
    private final PlanCatalog catalog;

    public PlanLimits(SubscriptionRepository subscriptions, PlanCatalog catalog) {
        this.subscriptions = subscriptions;
        this.catalog = catalog;
    }

    @Transactional(readOnly = true)
    public PlanCatalog.Plan currentPlan() {
        return currentPlan(TenantContext.requireTenantId());
    }

    @Transactional(readOnly = true)
    public PlanCatalog.Plan currentPlan(UUID tenantId) {
        Subscription subscription = subscriptions.findByTenantId(tenantId)
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
        return catalog.require(subscription.getPlanCode());
    }

    public void assertCanAddProduct(long currentCount) {
        PlanCatalog.Plan plan = currentPlan();
        if (currentCount >= plan.maxProducts()) {
            throw ApiException.planLimit("O plano " + plan.name() + " permite até " + plan.maxProducts() + " produtos.");
        }
    }

    public void assertCanAddCustomer(long currentCount) {
        PlanCatalog.Plan plan = currentPlan();
        if (currentCount >= plan.maxCustomers()) {
            throw ApiException.planLimit("O plano " + plan.name() + " permite até " + plan.maxCustomers() + " clientes.");
        }
    }

    public void assertCanAddOrder(long currentMonthCount) {
        PlanCatalog.Plan plan = currentPlan();
        if (currentMonthCount >= plan.maxOrdersPerMonth()) {
            throw ApiException.planLimit("O plano " + plan.name() + " permite até " + plan.maxOrdersPerMonth() + " pedidos neste mês.");
        }
    }

    public void assertCanAddUser(long currentCount) {
        PlanCatalog.Plan plan = currentPlan();
        if (currentCount >= plan.maxUsers()) {
            throw ApiException.planLimit("O plano " + plan.name() + " permite até " + plan.maxUsers() + " usuários.");
        }
    }
}
