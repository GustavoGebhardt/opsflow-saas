package com.opsflow.billing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "subscriptions")
public class Subscription {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false, unique = true)
    private UUID tenantId;

    @Column(name = "plan_code", nullable = false)
    private String planCode;

    @Column(nullable = false)
    private String status;

    @Column(nullable = false)
    private String provider;

    @Column(name = "provider_customer_id")
    private String providerCustomerId;

    @Column(name = "provider_subscription_id")
    private String providerSubscriptionId;

    @Column(name = "current_period_end")
    private Instant currentPeriodEnd;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Subscription() {}

    public Subscription(UUID id, UUID tenantId, String planCode, String status, String provider, Instant updatedAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.planCode = planCode;
        this.status = status;
        this.provider = provider;
        this.updatedAt = updatedAt;
    }

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public String getPlanCode() { return planCode; }
    public String getStatus() { return status; }
    public String getProvider() { return provider; }
    public String getProviderCustomerId() { return providerCustomerId; }
    public String getProviderSubscriptionId() { return providerSubscriptionId; }
    public Instant getCurrentPeriodEnd() { return currentPeriodEnd; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void activate(String planCode, String provider, Instant periodEnd) {
        this.planCode = planCode;
        this.status = "ACTIVE";
        this.provider = provider;
        this.currentPeriodEnd = periodEnd;
        this.updatedAt = Instant.now();
    }
}
