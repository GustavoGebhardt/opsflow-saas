package com.opsflow.billing;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.UUID;

@Repository
public class BillingUsageRepository {

    private final EntityManager entityManager;

    public BillingUsageRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public UsageSnapshot snapshot(UUID tenantId, Instant monthStart) {
        return new UsageSnapshot(
                count("select count(*) from products where tenant_id = :tenantId", tenantId),
                count("select count(*) from customers where tenant_id = :tenantId", tenantId),
                countSince("select count(*) from orders where tenant_id = :tenantId and created_at >= :from", tenantId, monthStart),
                count("select count(*) from users where tenant_id = :tenantId and active = true", tenantId)
        );
    }

    private long count(String sql, UUID tenantId) {
        Number value = (Number) entityManager.createNativeQuery(sql)
                .setParameter("tenantId", tenantId)
                .getSingleResult();
        return value.longValue();
    }

    private long countSince(String sql, UUID tenantId, Instant from) {
        Number value = (Number) entityManager.createNativeQuery(sql)
                .setParameter("tenantId", tenantId)
                .setParameter("from", from)
                .getSingleResult();
        return value.longValue();
    }

    public record UsageSnapshot(long products, long customers, long ordersThisMonth, long users) {}
}
