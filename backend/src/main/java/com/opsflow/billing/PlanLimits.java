package com.opsflow.billing;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.function.LongSupplier;
import java.util.function.ToIntFunction;

@Service
public class PlanLimits {

    private final SubscriptionRepository subscriptions;
    private final PlanCatalog catalog;

    public PlanLimits(SubscriptionRepository subscriptions, PlanCatalog catalog) {
        this.subscriptions = subscriptions;
        this.catalog = catalog;
    }

    @Transactional(readOnly = true)
    public PlanCatalog.Plan currentPlan(UUID tenantId) {
        Subscription subscription = subscriptions.findByTenantId(tenantId)
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
        return catalog.require(subscription.getPlanCode());
    }

    public void assertCanAddProduct(LongSupplier currentCount) {
        assertBelowLimit(currentCount, PlanCatalog.Plan::maxProducts, "produtos");
    }

    public void assertCanAddCustomer(LongSupplier currentCount) {
        assertBelowLimit(currentCount, PlanCatalog.Plan::maxCustomers, "clientes");
    }

    public void assertCanAddOrder(LongSupplier currentMonthCount) {
        assertBelowLimit(currentMonthCount, PlanCatalog.Plan::maxOrdersPerMonth, "pedidos neste mês");
    }

    public void assertCanAddUser(LongSupplier currentCount) {
        assertBelowLimit(currentCount, PlanCatalog.Plan::maxUsers, "usuários");
    }

    /**
     * Counts only after locking the subscription. The lock lasts until the caller's transaction ends, so two
     * simultaneous creations cannot both see the last free slot.
     */
    private void assertBelowLimit(LongSupplier currentCount, ToIntFunction<PlanCatalog.Plan> limit, String what) {
        Subscription subscription = subscriptions.findForUpdate(TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Assinatura não encontrada."));
        PlanCatalog.Plan plan = catalog.require(subscription.getPlanCode());
        int max = limit.applyAsInt(plan);
        if (currentCount.getAsLong() >= max) {
            throw ApiException.planLimit("O plano " + plan.name() + " permite até " + max + " " + what + ".");
        }
    }
}
