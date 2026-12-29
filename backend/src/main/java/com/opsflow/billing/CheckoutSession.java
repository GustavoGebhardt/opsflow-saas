package com.opsflow.billing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "checkout_sessions")
public class CheckoutSession {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "plan_code", nullable = false)
    private String planCode;

    @Column(nullable = false)
    private String method;

    @Column(nullable = false)
    private String status;

    @Column(name = "amount_cents", nullable = false)
    private long amountCents;

    @Column(nullable = false)
    private String provider;

    @Column(name = "provider_session_id")
    private String providerSessionId;

    @Column(name = "pix_copy_paste")
    private String pixCopyPaste;

    @Column(name = "checkout_url")
    private String checkoutUrl;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected CheckoutSession() {}

    public CheckoutSession(UUID id, UUID tenantId, String planCode, String method, long amountCents, String provider, Instant createdAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.planCode = planCode;
        this.method = method;
        this.status = "PENDING";
        this.amountCents = amountCents;
        this.provider = provider;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public String getPlanCode() { return planCode; }
    public String getMethod() { return method; }
    public String getStatus() { return status; }
    public long getAmountCents() { return amountCents; }
    public String getProvider() { return provider; }
    public String getProviderSessionId() { return providerSessionId; }
    public String getPixCopyPaste() { return pixCopyPaste; }
    public String getCheckoutUrl() { return checkoutUrl; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCompletedAt() { return completedAt; }

    public void setProviderSessionId(String providerSessionId) { this.providerSessionId = providerSessionId; }
    public void setPixCopyPaste(String pixCopyPaste) { this.pixCopyPaste = pixCopyPaste; }
    public void setCheckoutUrl(String checkoutUrl) { this.checkoutUrl = checkoutUrl; }

    public void complete() {
        completeAt(Instant.now());
    }

    public void completeAt(Instant when) {
        this.status = "PAID";
        this.completedAt = when;
    }

    public void cancel() {
        if ("PENDING".equals(this.status)) {
            this.status = "CANCELLED";
        }
    }
}
