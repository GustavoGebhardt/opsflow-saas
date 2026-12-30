package com.opsflow.orders;

import com.opsflow.shared.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    public PageResponse<OrderService.OrderView> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) int size
    ) {
        return orders.list(q, status, page, size);
    }

    @GetMapping("/{id}")
    public OrderService.OrderView get(@PathVariable UUID id) {
        return orders.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderService.OrderView create(@Valid @RequestBody OrderService.OrderRequest request) {
        return orders.create(request);
    }

    @PutMapping("/{id}")
    public OrderService.OrderView update(@PathVariable UUID id, @Valid @RequestBody OrderService.OrderRequest request) {
        return orders.update(id, request);
    }

    @PostMapping("/{id}/confirm")
    public OrderService.OrderView confirm(@PathVariable UUID id) {
        return orders.confirm(id);
    }

    @PostMapping("/{id}/fulfill")
    public OrderService.OrderView fulfill(@PathVariable UUID id) {
        return orders.fulfill(id);
    }

    @PostMapping("/{id}/cancel")
    public OrderService.OrderView cancel(@PathVariable UUID id) {
        return orders.cancel(id);
    }
}
