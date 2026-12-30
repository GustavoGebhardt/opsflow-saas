package com.opsflow.customers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    Optional<Customer> findByIdAndTenantId(UUID id, UUID tenantId);

    List<Customer> findByTenantIdAndIdIn(UUID tenantId, Collection<UUID> ids);

    long countByTenantId(UUID tenantId);

    @Query("""
            select c from Customer c
            where c.tenantId = :tenantId
              and (:q = '' or lower(c.name) like lower(concat('%', :q, '%'))
                   or lower(coalesce(c.email, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(c.document, '')) like lower(concat('%', :q, '%')))
              and (:active is null or c.active = :active)
            """)
    Page<Customer> search(
            @Param("tenantId") UUID tenantId,
            @Param("q") String q,
            @Param("active") Boolean active,
            Pageable pageable
    );
}
