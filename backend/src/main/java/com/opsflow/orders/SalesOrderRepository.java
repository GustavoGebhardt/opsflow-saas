package com.opsflow.orders;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SalesOrderRepository extends JpaRepository<SalesOrder, UUID> {

    Optional<SalesOrder> findByIdAndTenantId(UUID id, UUID tenantId);

    long countByTenantIdAndCreatedAtGreaterThanEqual(UUID tenantId, Instant start);

    long countByTenantId(UUID tenantId);

    @Query("""
            select o from SalesOrder o
            where o.tenantId = :tenantId
              and (:status = '' or o.status = :status)
              and (:q = '' or lower(o.number) like lower(concat('%', :q, '%')))
            """)
    Page<SalesOrder> search(
            @Param("tenantId") UUID tenantId,
            @Param("q") String q,
            @Param("status") String status,
            Pageable pageable
    );

    @Query("""
            select coalesce(sum(o.totalCents), 0) from SalesOrder o
            where o.tenantId = :tenantId and o.status in ('CONFIRMED', 'FULFILLED')
              and o.createdAt >= :from
            """)
    long revenueSince(@Param("tenantId") UUID tenantId, @Param("from") Instant from);

    @Query("""
            select o from SalesOrder o
            where o.tenantId = :tenantId and o.status in ('CONFIRMED', 'FULFILLED')
              and o.createdAt >= :from
            order by o.createdAt
            """)
    List<SalesOrder> confirmedSince(@Param("tenantId") UUID tenantId, @Param("from") Instant from);

    List<SalesOrder> findTop8ByTenantIdOrderByCreatedAtDesc(UUID tenantId);
}
