package com.opsflow.customers;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customers")
public class Customer {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(nullable = false)
    private String name;

    private String email;
    private String phone;
    private String document;
    private String city;
    private String state;
    private String notes;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Customer() {}

    public Customer(UUID id, UUID tenantId, String name, String email, String phone, String document,
                    String city, String state, String notes, Instant now) {
        this.id = id;
        this.tenantId = tenantId;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.document = document;
        this.city = city;
        this.state = state;
        this.notes = notes;
        this.active = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getDocument() { return document; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public String getNotes() { return notes; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(String name, String email, String phone, String document, String city, String state, String notes, boolean active) {
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.document = document;
        this.city = city;
        this.state = state;
        this.notes = notes;
        this.active = active;
        this.updatedAt = Instant.now();
    }
}
