package com.opsflow.billing;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    Optional<Subscription> findByTenantId(UUID tenantId);

    /**
     * Row lock used as the per-tenant mutex for plan limits and billing changes.
     * Take it before reading whatever the lock is meant to protect.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Subscription s where s.tenantId = :tenantId")
    Optional<Subscription> findForUpdate(@Param("tenantId") UUID tenantId);
}
