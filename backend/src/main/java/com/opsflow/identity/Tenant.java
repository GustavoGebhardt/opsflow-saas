package com.opsflow.identity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "tenants")
public class Tenant {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    private String document;

    @Column(name = "plan_code", nullable = false)
    private String planCode;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Tenant() {}

    public Tenant(UUID id, String name, String slug, String document, String planCode, Instant createdAt) {
        this.id = id;
        this.name = name;
        this.slug = slug;
        this.document = document;
        this.planCode = planCode;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getSlug() { return slug; }
    public String getDocument() { return document; }
    public String getPlanCode() { return planCode; }
    public Instant getCreatedAt() { return createdAt; }

    public void setName(String name) { this.name = name; }
    public void setDocument(String document) { this.document = document; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }
}
