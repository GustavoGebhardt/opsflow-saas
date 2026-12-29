package com.opsflow.billing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CheckoutSessionRepository extends JpaRepository<CheckoutSession, UUID> {
    Optional<CheckoutSession> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<CheckoutSession> findByProviderSessionId(String providerSessionId);
    java.util.List<CheckoutSession> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    java.util.List<CheckoutSession> findByTenantIdAndStatus(UUID tenantId, String status);
}
