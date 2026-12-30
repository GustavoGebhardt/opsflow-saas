package com.opsflow.inventory;

import com.opsflow.billing.PlanLimits;
import com.opsflow.files.FileService;
import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.PageResponse;
import com.opsflow.shared.TenantContext;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class InventoryService {

    /** Together with the order limits, these keep every total far from overflowing a long. */
    private static final long MAX_PRICE_CENTS = 9_999_999_999L;
    private static final int MAX_QUANTITY = 1_000_000;

    private final ProductRepository products;
    private final StockMovementRepository movements;
    private final PlanLimits planLimits;
    private final FileService fileService;

    public InventoryService(
            ProductRepository products,
            StockMovementRepository movements,
            PlanLimits planLimits,
            FileService fileService
    ) {
        this.products = products;
        this.movements = movements;
        this.planLimits = planLimits;
        this.fileService = fileService;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductView> list(String q, Boolean active, boolean lowStock, int page, int size) {
        UUID tenantId = TenantContext.requireTenantId();
        var result = products.search(
                tenantId,
                q == null ? "" : q.trim(),
                active,
                lowStock,
                PageRequest.of(page, Math.min(size, 100), Sort.by("name").ascending())
        );
        return PageResponse.from(result, ProductView::from);
    }

    @Transactional(readOnly = true)
    public ProductView get(UUID id) {
        return ProductView.from(require(id));
    }

    @Transactional
    public ProductView create(ProductRequest request) {
        Access.requireWrite();
        UUID tenantId = TenantContext.requireTenantId();
        planLimits.assertCanAddProduct(() -> products.countByTenantId(tenantId));
        String sku = request.sku().trim().toUpperCase(Locale.ROOT);
        if (products.existsByTenantIdAndSkuIgnoreCase(tenantId, sku)) {
            throw ApiException.conflict("Já existe um produto com este SKU.");
        }
        Product product = new Product(
                UUID.randomUUID(), tenantId, sku, request.name().trim(), blankToNull(request.description()),
                request.unit().trim(), request.priceCents(), request.costCents() == null ? 0 : request.costCents(),
                0, request.lowStockThreshold(), Instant.now()
        );
        Product saved = products.save(product);
        if (request.initialStock() != null && request.initialStock() > 0) {
            applyMovement(saved, "IN", request.initialStock(), "Estoque inicial", null, null);
        }
        return ProductView.from(saved);
    }

    @Transactional
    public ProductView update(UUID id, ProductRequest request) {
        Access.requireWrite();
        Product product = requireForUpdate(id);
        String sku = request.sku().trim().toUpperCase(Locale.ROOT);
        if (!product.getSku().equalsIgnoreCase(sku)
                && products.existsByTenantIdAndSkuIgnoreCase(product.getTenantId(), sku)) {
            throw ApiException.conflict("Já existe um produto com este SKU.");
        }
        product.update(
                sku, request.name().trim(), blankToNull(request.description()), request.unit().trim(),
                request.priceCents(), request.costCents() == null ? 0 : request.costCents(),
                request.lowStockThreshold(), request.active() == null || request.active()
        );
        return ProductView.from(product);
    }

    @Transactional
    public ProductView move(UUID id, MovementRequest request) {
        Access.requireWrite();
        Product product = requireForUpdate(id);
        String type = request.type().toUpperCase(Locale.ROOT);
        int qty = request.quantity();
        if (("IN".equals(type) || "OUT".equals(type)) && qty < 1) {
            throw ApiException.badRequest("Informe uma quantidade maior que zero.");
        }
        if ("ADJUST".equals(type) && qty < 0) {
            throw ApiException.badRequest("O ajuste não pode deixar o estoque negativo.");
        }
        int delta = switch (type) {
            case "IN" -> qty;
            case "OUT" -> -qty;
            case "ADJUST" -> qty - product.getStockQuantity();
            default -> throw ApiException.badRequest("Tipo de movimento inválido.");
        };
        if (delta == 0) {
            return ProductView.from(product);
        }
        applyMovement(product, type, delta, request.reason(), null, null);
        return ProductView.from(product);
    }

    @Transactional
    public void consumeForOrder(UUID productId, int quantity, UUID orderId) {
        Product product = requireForUpdate(productId);
        applyMovement(product, "OUT", -quantity, "Pedido confirmado", "ORDER", orderId);
    }

    @Transactional
    public void restoreForOrder(UUID productId, int quantity, UUID orderId) {
        Product product = requireForUpdate(productId);
        applyMovement(product, "IN", quantity, "Pedido cancelado", "ORDER", orderId);
    }

    @Transactional(readOnly = true)
    public ProductSnapshot snapshot(UUID productId) {
        Product product = require(productId);
        if (!product.isActive()) {
            throw ApiException.badRequest("Produto inativo: " + product.getName());
        }
        return new ProductSnapshot(product.getId(), product.getSku(), product.getName(), product.getPriceCents(), product.getStockQuantity());
    }

    @Transactional(readOnly = true)
    public PageResponse<MovementView> movements(UUID productId, int page, int size) {
        require(productId);
        var result = movements.findByTenantIdAndProductIdOrderByCreatedAtDesc(
                TenantContext.requireTenantId(), productId, PageRequest.of(page, Math.min(size, 100))
        );
        return PageResponse.from(result, MovementView::from);
    }

    @Transactional(readOnly = true)
    public List<ProductView> lowStockAlerts() {
        UUID tenantId = TenantContext.requireTenantId();
        return products.search(tenantId, "", true, true, PageRequest.of(0, 20, Sort.by("stockQuantity")))
                .map(ProductView::from)
                .getContent();
    }

    @Transactional
    public ProductView attachImage(UUID id, MultipartFile file) {
        Access.requireWrite();
        Product product = requireForUpdate(id);
        if (file.getContentType() == null || !file.getContentType().startsWith("image/")) {
            throw ApiException.badRequest("Envie uma imagem.");
        }
        var stored = fileService.upload(file, "products");
        product.setImageKey(stored.key());
        return ProductView.from(product);
    }

    @Transactional
    public FileService.FileView exportCsv() {
        Access.requireWrite();
        UUID tenantId = TenantContext.requireTenantId();
        StringBuilder csv = new StringBuilder("sku,nome,unidade,preco,estoque,limite\n");
        products.search(tenantId, "", null, false, PageRequest.of(0, 5000, Sort.by("sku")))
                .forEach(p -> csv.append(csvField(p.getSku())).append(',')
                        .append(csvField(p.getName())).append(',')
                        .append(csvField(p.getUnit())).append(',')
                        .append(p.getPriceCents()).append(',')
                        .append(p.getStockQuantity()).append(',')
                        .append(p.getLowStockThreshold()).append('\n'));
        return fileService.storeBytes("exports", "estoque-" + UUID.randomUUID() + ".csv",
                csv.toString().getBytes(StandardCharsets.UTF_8), "text/csv");
    }

    @Transactional(readOnly = true)
    public long countLowStock() {
        return products.countLowStock(TenantContext.requireTenantId());
    }

    private void applyMovement(Product product, String type, int delta, String reason, String refType, UUID refId) {
        try {
            int balance = product.applyDelta(delta);
            products.save(product);
            movements.save(new StockMovement(
                    UUID.randomUUID(), product.getTenantId(), product.getId(), type, delta, balance,
                    reason, refType, refId, TenantContext.requireUser().userId(), Instant.now()
            ));
        } catch (IllegalStateException ex) {
            throw ApiException.badRequest("Estoque insuficiente para " + product.getName() + ".");
        }
    }

    private Product requireForUpdate(UUID id) {
        return products.findForUpdate(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Produto não encontrado."));
    }

    private Product require(UUID id) {
        return products.findByIdAndTenantId(id, TenantContext.requireTenantId())
                .orElseThrow(() -> ApiException.notFound("Produto não encontrado."));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String csvField(String value) {
        // Spreadsheets run cells that start with these characters as formulas.
        String safe = !value.isEmpty() && "=+-@".indexOf(value.charAt(0)) >= 0 ? "'" + value : value;
        if (safe.contains(",") || safe.contains("\"") || safe.contains("\n") || safe.contains("\r")) {
            return '"' + safe.replace("\"", "\"\"") + '"';
        }
        return safe;
    }

    public record ProductRequest(
            @NotBlank @Size(max = 64) String sku,
            @NotBlank @Size(max = 180) String name,
            @Size(max = 1000) String description,
            @NotBlank @Size(max = 20) String unit,
            @NotNull @Min(0) @Max(MAX_PRICE_CENTS) Long priceCents,
            @Min(0) @Max(MAX_PRICE_CENTS) Long costCents,
            @NotNull @Min(0) Integer lowStockThreshold,
            @Min(0) @Max(MAX_QUANTITY) Integer initialStock,
            Boolean active
    ) {}

    public record MovementRequest(
            @NotBlank String type,
            @NotNull @Max(MAX_QUANTITY) Integer quantity,
            @Size(max = 240) String reason
    ) {}

    public record ProductView(
            UUID id, String sku, String name, String description, String unit,
            long priceCents, long costCents, int stockQuantity, int lowStockThreshold,
            boolean lowStock, String imageKey, boolean active, Instant updatedAt
    ) {
        static ProductView from(Product p) {
            return new ProductView(
                    p.getId(), p.getSku(), p.getName(), p.getDescription(), p.getUnit(),
                    p.getPriceCents(), p.getCostCents(), p.getStockQuantity(), p.getLowStockThreshold(),
                    p.isLowStock(), p.getImageKey(), p.isActive(), p.getUpdatedAt()
            );
        }
    }

    public record MovementView(UUID id, String type, int quantity, int balanceAfter, String reason, Instant createdAt) {
        static MovementView from(StockMovement m) {
            return new MovementView(m.getId(), m.getType(), m.getQuantity(), m.getBalanceAfter(), m.getReason(), m.getCreatedAt());
        }
    }

    public record ProductSnapshot(UUID id, String sku, String name, long priceCents, int stockQuantity) {}
}
