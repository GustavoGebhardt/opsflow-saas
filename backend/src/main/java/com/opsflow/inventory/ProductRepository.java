package com.opsflow.inventory;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    Optional<Product> findByIdAndTenantId(UUID id, UUID tenantId);

    /** Row lock for every write: an update rewrites the whole row, stock included. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id and p.tenantId = :tenantId")
    Optional<Product> findForUpdate(@Param("id") UUID id, @Param("tenantId") UUID tenantId);

    boolean existsByTenantIdAndSkuIgnoreCase(UUID tenantId, String sku);

    long countByTenantId(UUID tenantId);

    @Query("""
            select p from Product p
            where p.tenantId = :tenantId
              and (:q = '' or lower(p.name) like lower(concat('%', :q, '%'))
                   or lower(p.sku) like lower(concat('%', :q, '%')))
              and (:active is null or p.active = :active)
              and (:lowStock = false or (p.active = true and p.stockQuantity <= p.lowStockThreshold))
            """)
    Page<Product> search(
            @Param("tenantId") UUID tenantId,
            @Param("q") String q,
            @Param("active") Boolean active,
            @Param("lowStock") boolean lowStock,
            Pageable pageable
    );

    @Query("select count(p) from Product p where p.tenantId = :tenantId and p.active = true and p.stockQuantity <= p.lowStockThreshold")
    long countLowStock(@Param("tenantId") UUID tenantId);
}
