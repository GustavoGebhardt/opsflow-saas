package com.opsflow.billing;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CheckoutSessionRepository extends JpaRepository<CheckoutSession, UUID> {
    Optional<CheckoutSession> findByIdAndTenantId(UUID id, UUID tenantId);

    @Query("select c.id from CheckoutSession c where c.providerSessionId = :providerSessionId")
    Optional<UUID> findIdByProviderSessionId(@Param("providerSessionId") String providerSessionId);

    @Query("select c.tenantId from CheckoutSession c where c.id = :id")
    Optional<UUID> findTenantIdById(@Param("id") UUID id);

    List<CheckoutSession> findTop50ByTenantIdAndStatusInOrderByCreatedAtDesc(UUID tenantId, Collection<String> statuses);

    List<CheckoutSession> findByTenantIdAndStatus(UUID tenantId, String status);
}
