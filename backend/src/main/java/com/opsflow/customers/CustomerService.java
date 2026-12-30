package com.opsflow.customers;

import com.opsflow.billing.PlanLimits;
import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.PageResponse;
import com.opsflow.shared.TenantContext;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private final CustomerRepository customers;
    private final PlanLimits planLimits;

    public CustomerService(CustomerRepository customers, PlanLimits planLimits) {
        this.customers = customers;
        this.planLimits = planLimits;
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerView> list(String q, Boolean active, int page, int size) {
        var result = customers.search(
                TenantContext.requireTenantId(),
                q == null ? "" : q.trim(),
                active,
                PageRequest.of(page, Math.min(size, 100), Sort.by("name"))
        );
        return PageResponse.from(result, CustomerView::from);
    }

    @Transactional(readOnly = true)
    public CustomerView get(UUID id) {
        return CustomerView.from(require(id));
    }

    @Transactional(readOnly = true)
    public CustomerSnapshot requireActive(UUID id) {
        Customer customer = require(id);
        if (!customer.isActive()) {
            throw ApiException.badRequest("Cliente inativo.");
        }
        return new CustomerSnapshot(customer.getId(), customer.getName());
    }

    @Transactional
    public CustomerView create(CustomerRequest request) {
        Access.requireWrite();
        UUID tenantId = TenantContext.requireTenantId();
        planLimits.assertCanAddCustomer(() -> customers.countByTenantId(tenantId));
        Customer customer = new Customer(
                UUID.randomUUID(), tenantId, request.name().trim(), blankToNull(request.email()),
                blankToNull(request.phone()), blankToNull(request.document()), blankToNull(request.city()),
                blankToNull(request.state()), blankToNull(request.notes()), Instant.now()
        );
        customers.save(customer);
        return CustomerView.from(customer);
    }

    @Transactional
    public CustomerView update(UUID id, CustomerRequest request) {
        Access.requireWrite();
        Customer customer = require(id);
        customer.update(
                request.name().trim(), blankToNull(request.email()), blankToNull(request.phone()),
                blankToNull(request.document()), blankToNull(request.city()), blankToNull(request.state()),
                blankToNull(request.notes()), request.active() == null || request.active()
        );
        return CustomerView.from(customer);
    }

    @Transactional(readOnly = true)
    public Map<UUID, String> namesById(Collection<UUID> ids) {
        return customers.findByTenantIdAndIdIn(TenantContext.requireTenantId(), ids).stream()
                .collect(Collectors.toMap(Customer::getId, Customer::getName));
    }

    @Transactional(readOnly = true)
    public long count() {
        return customers.countByTenantId(TenantContext.requireTenantId());
    }

    private Customer require(UUID id) {
        return customers.findByIdAndTenantId(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Cliente não encontrado."));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record CustomerRequest(
            @NotBlank @Size(max = 180) String name,
            @Email @Size(max = 180) String email,
            @Size(max = 40) String phone,
            @Size(max = 32) String document,
            @Size(max = 80) String city,
            @Size(max = 2) String state,
            @Size(max = 1000) String notes,
            Boolean active
    ) {}

    public record CustomerView(
            UUID id, String name, String email, String phone, String document,
            String city, String state, String notes, boolean active, Instant updatedAt
    ) {
        static CustomerView from(Customer c) {
            return new CustomerView(
                    c.getId(), c.getName(), c.getEmail(), c.getPhone(), c.getDocument(),
                    c.getCity(), c.getState(), c.getNotes(), c.isActive(), c.getUpdatedAt()
            );
        }
    }

    public record CustomerSnapshot(UUID id, String name) {}
}
