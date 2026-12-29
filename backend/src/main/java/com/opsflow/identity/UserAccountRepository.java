package com.opsflow.identity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);
    Optional<UserAccount> findByIdAndTenantId(UUID id, UUID tenantId);
    List<UserAccount> findByTenantIdOrderByNameAsc(UUID tenantId);
    boolean existsByTenantIdAndEmailIgnoreCase(UUID tenantId, String email);
    long countByTenantIdAndActiveTrue(UUID tenantId);
}
