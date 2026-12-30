package com.opsflow.orders;

import com.opsflow.billing.PlanLimits;
import com.opsflow.customers.CustomerService;
import com.opsflow.inventory.InventoryService;
import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.BusinessTime;
import com.opsflow.shared.PageResponse;
import com.opsflow.shared.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final SalesOrderRepository orders;
    private final CustomerService customers;
    private final InventoryService inventory;
    private final PlanLimits planLimits;

    public OrderService(
            SalesOrderRepository orders,
            CustomerService customers,
            InventoryService inventory,
            PlanLimits planLimits
    ) {
        this.orders = orders;
        this.customers = customers;
        this.inventory = inventory;
        this.planLimits = planLimits;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderView> list(String q, String status, int page, int size) {
        var result = orders.search(
                TenantContext.requireTenantId(),
                q == null ? "" : q.trim(),
                status == null ? "" : status.trim(),
                PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        Map<UUID, String> customerNames = customers.namesById(
                result.stream().map(SalesOrder::getCustomerId).collect(Collectors.toSet())
        );
        return PageResponse.from(result, order -> toView(order, customerNames));
    }

    @Transactional(readOnly = true)
    public OrderView get(UUID id) {
        return toView(require(id));
    }

    @Transactional
    public OrderView create(OrderRequest request) {
        Access.requireWrite();
        UUID tenantId = TenantContext.requireTenantId();
        Instant monthStart = BusinessTime.startOfMonth(Instant.now());
        planLimits.assertCanAddOrder(() -> orders.countByTenantIdAndCreatedAtGreaterThanEqual(tenantId, monthStart));
        var customer = customers.requireActive(request.customerId());
        SalesOrder order = new SalesOrder(
                UUID.randomUUID(),
                tenantId,
                customer.id(),
                nextNumber(tenantId),
                blankToNull(request.notes()),
                TenantContext.requireUser().userId(),
                Instant.now()
        );
        order.replaceItems(buildItems(order, request.items()));
        orders.save(order);
        return toView(order);
    }

    @Transactional
    public OrderView update(UUID id, OrderRequest request) {
        Access.requireWrite();
        SalesOrder order = requireForUpdate(id);
        if (!"DRAFT".equals(order.getStatus())) {
            throw ApiException.badRequest("Só é possível editar pedidos em rascunho.");
        }
        var customer = customers.requireActive(request.customerId());
        order.changeCustomer(customer.id());
        order.setNotes(blankToNull(request.notes()));
        order.replaceItems(buildItems(order, request.items()));
        return toView(order);
    }

    @Transactional
    public OrderView confirm(UUID id) {
        Access.requireWrite();
        SalesOrder order = requireForUpdate(id);
        if (!"DRAFT".equals(order.getStatus())) {
            throw ApiException.badRequest("Apenas rascunhos podem ser confirmados.");
        }
        if (order.getItems().isEmpty()) {
            throw ApiException.badRequest("Inclua ao menos um item.");
        }
        for (OrderItem item : itemsInLockOrder(order)) {
            inventory.consumeForOrder(item.getProductId(), item.getQuantity(), order.getId());
        }
        order.confirm();
        return toView(order);
    }

    @Transactional
    public OrderView fulfill(UUID id) {
        Access.requireWrite();
        SalesOrder order = requireForUpdate(id);
        if (!"CONFIRMED".equals(order.getStatus())) {
            throw ApiException.badRequest("Apenas pedidos confirmados podem ser expedidos.");
        }
        order.fulfill();
        return toView(order);
    }

    @Transactional
    public OrderView cancel(UUID id) {
        Access.requireWrite();
        SalesOrder order = requireForUpdate(id);
        if ("FULFILLED".equals(order.getStatus()) || "CANCELLED".equals(order.getStatus())) {
            throw ApiException.badRequest("Este pedido não pode ser cancelado.");
        }
        if ("CONFIRMED".equals(order.getStatus())) {
            for (OrderItem item : itemsInLockOrder(order)) {
                inventory.restoreForOrder(item.getProductId(), item.getQuantity(), order.getId());
            }
        }
        order.cancel();
        return toView(order);
    }

    private List<OrderItem> buildItems(SalesOrder order, List<OrderItemRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            throw ApiException.badRequest("Inclua ao menos um item.");
        }
        List<OrderItem> items = new ArrayList<>();
        for (OrderItemRequest request : requests) {
            var product = inventory.snapshot(request.productId());
            items.add(new OrderItem(
                    UUID.randomUUID(), order.getTenantId(), order, product.id(), product.name(),
                    product.sku(), request.quantity(), product.priceCents()
            ));
        }
        return items;
    }

    /** Always lock products in the same order, so orders that share items cannot deadlock. */
    private static List<OrderItem> itemsInLockOrder(SalesOrder order) {
        return order.getItems().stream().sorted(Comparator.comparing(OrderItem::getProductId)).toList();
    }

    private SalesOrder requireForUpdate(UUID id) {
        return orders.findForUpdate(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Pedido não encontrado."));
    }

    private SalesOrder require(UUID id) {
        return orders.findByIdAndTenantId(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Pedido não encontrado."));
    }

    /** Safe because orders are never deleted and assertCanAddOrder already serialized this tenant's creations. */
    private String nextNumber(UUID tenantId) {
        long count = orders.countByTenantId(tenantId) + 1;
        return "PED-%04d".formatted(count);
    }

    private OrderView toView(SalesOrder order) {
        return toView(order, customers.namesById(Set.of(order.getCustomerId())));
    }

    private static OrderView toView(SalesOrder order, Map<UUID, String> customerNames) {
        return new OrderView(
                order.getId(),
                order.getNumber(),
                order.getStatus(),
                order.getCustomerId(),
                customerNames.get(order.getCustomerId()),
                order.getNotes(),
                order.getTotalCents(),
                order.getCreatedAt(),
                order.getConfirmedAt(),
                order.getItems().stream().map(item -> new OrderItemView(
                        item.getId(), item.getProductId(), item.getSku(), item.getProductName(),
                        item.getQuantity(), item.getUnitPriceCents(), item.getLineTotalCents()
                )).toList()
        );
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record OrderRequest(
            @NotNull UUID customerId,
            @Size(max = 1000) String notes,
            @NotEmpty @Size(max = 200) List<@Valid OrderItemRequest> items
    ) {}

    public record OrderItemRequest(@NotNull UUID productId, @Min(1) @Max(1_000_000) int quantity) {}

    public record OrderItemView(
            UUID id, UUID productId, String sku, String productName,
            int quantity, long unitPriceCents, long lineTotalCents
    ) {}

    public record OrderView(
            UUID id, String number, String status, UUID customerId, String customerName,
            String notes, long totalCents, Instant createdAt, Instant confirmedAt, List<OrderItemView> items
    ) {}
}
