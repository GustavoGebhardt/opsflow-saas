package com.opsflow.orders;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "orders")
public class SalesOrder {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @Column(nullable = false)
    private String number;

    @Column(nullable = false)
    private String status;

    private String notes;

    @Column(name = "total_cents", nullable = false)
    private long totalCents;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<OrderItem> items = new ArrayList<>();

    protected SalesOrder() {}

    public SalesOrder(UUID id, UUID tenantId, UUID customerId, String number, String notes, UUID createdBy, Instant now) {
        this.id = id;
        this.tenantId = tenantId;
        this.customerId = customerId;
        this.number = number;
        this.status = "DRAFT";
        this.notes = notes;
        this.totalCents = 0;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public UUID getCustomerId() { return customerId; }
    public String getNumber() { return number; }
    public String getStatus() { return status; }
    public String getNotes() { return notes; }
    public long getTotalCents() { return totalCents; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getConfirmedAt() { return confirmedAt; }
    public List<OrderItem> getItems() { return items; }

    public void replaceItems(List<OrderItem> next) {
        items.clear();
        items.addAll(next);
        recalc();
        this.updatedAt = Instant.now();
    }

    public void changeCustomer(UUID customerId) {
        this.customerId = customerId;
        this.updatedAt = Instant.now();
    }

    public void setNotes(String notes) {
        this.notes = notes;
        this.updatedAt = Instant.now();
    }

    public void confirm() {
        this.status = "CONFIRMED";
        this.confirmedAt = Instant.now();
        this.updatedAt = this.confirmedAt;
    }

    public void fulfill() {
        this.status = "FULFILLED";
        this.updatedAt = Instant.now();
    }

    public void cancel() {
        this.status = "CANCELLED";
        this.updatedAt = Instant.now();
    }

    private void recalc() {
        this.totalCents = items.stream().mapToLong(OrderItem::getLineTotalCents).sum();
    }
}
