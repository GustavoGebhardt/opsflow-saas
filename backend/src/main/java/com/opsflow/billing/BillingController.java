package com.opsflow.billing;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final BillingService billing;
    private final PlanCatalog catalog;

    public BillingController(BillingService billing, PlanCatalog catalog) {
        this.billing = billing;
        this.catalog = catalog;
    }

    @GetMapping("/plans")
    public List<PlanCatalog.Plan> plans() {
        return catalog.all();
    }

    @GetMapping
    public BillingService.BillingOverview overview() {
        return billing.overview();
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public BillingService.CheckoutView checkout(@Valid @RequestBody CheckoutRequest request) {
        return billing.startCheckout(request.planCode(), request.method());
    }

    @GetMapping("/checkout/{id}")
    public BillingService.CheckoutView checkout(@PathVariable UUID id) {
        return billing.getCheckout(id);
    }

    @PostMapping("/checkout/{id}/confirm")
    public BillingService.CheckoutView confirm(@PathVariable UUID id) {
        return billing.confirmSimulated(id);
    }

    @PostMapping("/webhooks/simulated")
    public void simulatedWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "X-OpsFlow-Signature", required = false) String signature
    ) {
        billing.handleSimulatedWebhook(payload, signature);
    }

    @PostMapping("/webhooks/stripe")
    public void stripeWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String signature
    ) {
        billing.handleStripeWebhook(payload, signature);
    }

    public record CheckoutRequest(@NotBlank String planCode, String method) {}
}
