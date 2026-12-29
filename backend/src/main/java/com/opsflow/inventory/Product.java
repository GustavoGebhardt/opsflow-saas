package com.opsflow.inventory;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "products")
public class Product {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(nullable = false)
    private String sku;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(nullable = false)
    private String unit;

    @Column(name = "price_cents", nullable = false)
    private long priceCents;

    @Column(name = "cost_cents", nullable = false)
    private long costCents;

    @Column(name = "stock_quantity", nullable = false)
    private int stockQuantity;

    @Column(name = "low_stock_threshold", nullable = false)
    private int lowStockThreshold;

    @Column(name = "image_key")
    private String imageKey;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Product() {}

    public Product(UUID id, UUID tenantId, String sku, String name, String description, String unit,
                   long priceCents, long costCents, int stockQuantity, int lowStockThreshold, Instant now) {
        this.id = id;
        this.tenantId = tenantId;
        this.sku = sku;
        this.name = name;
        this.description = description;
        this.unit = unit;
        this.priceCents = priceCents;
        this.costCents = costCents;
        this.stockQuantity = stockQuantity;
        this.lowStockThreshold = lowStockThreshold;
        this.active = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public String getSku() { return sku; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getUnit() { return unit; }
    public long getPriceCents() { return priceCents; }
    public long getCostCents() { return costCents; }
    public int getStockQuantity() { return stockQuantity; }
    public int getLowStockThreshold() { return lowStockThreshold; }
    public String getImageKey() { return imageKey; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public boolean isLowStock() {
        return active && stockQuantity <= lowStockThreshold;
    }

    public void update(String sku, String name, String description, String unit, long priceCents, long costCents,
                       int lowStockThreshold, boolean active) {
        this.sku = sku;
        this.name = name;
        this.description = description;
        this.unit = unit;
        this.priceCents = priceCents;
        this.costCents = costCents;
        this.lowStockThreshold = lowStockThreshold;
        this.active = active;
        this.updatedAt = Instant.now();
    }

    public void setImageKey(String imageKey) {
        this.imageKey = imageKey;
        this.updatedAt = Instant.now();
    }

    public int applyDelta(int delta) {
        int next = this.stockQuantity + delta;
        if (next < 0) {
            throw new IllegalStateException("Estoque insuficiente");
        }
        this.stockQuantity = next;
        this.updatedAt = Instant.now();
        return next;
    }
}
