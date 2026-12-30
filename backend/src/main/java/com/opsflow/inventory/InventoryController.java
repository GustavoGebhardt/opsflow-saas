package com.opsflow.inventory;

import com.opsflow.files.FileService;
import com.opsflow.shared.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/products")
public class InventoryController {

    private final InventoryService inventory;

    public InventoryController(InventoryService inventory) {
        this.inventory = inventory;
    }

    @GetMapping
    public PageResponse<InventoryService.ProductView> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "false") boolean lowStock,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) int size
    ) {
        return inventory.list(q, active, lowStock, page, size);
    }

    @GetMapping("/alerts")
    public List<InventoryService.ProductView> alerts() {
        return inventory.lowStockAlerts();
    }

    @PostMapping("/export")
    public FileService.FileView export() {
        return inventory.exportCsv();
    }

    @GetMapping("/{id}")
    public InventoryService.ProductView get(@PathVariable UUID id) {
        return inventory.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InventoryService.ProductView create(@Valid @RequestBody InventoryService.ProductRequest request) {
        return inventory.create(request);
    }

    @PutMapping("/{id}")
    public InventoryService.ProductView update(@PathVariable UUID id, @Valid @RequestBody InventoryService.ProductRequest request) {
        return inventory.update(id, request);
    }

    @PostMapping("/{id}/movements")
    public InventoryService.ProductView move(@PathVariable UUID id, @Valid @RequestBody InventoryService.MovementRequest request) {
        return inventory.move(id, request);
    }

    @GetMapping("/{id}/movements")
    public PageResponse<InventoryService.MovementView> movements(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) int size
    ) {
        return inventory.movements(id, page, size);
    }

    @PostMapping(path = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public InventoryService.ProductView image(@PathVariable UUID id, @RequestPart("file") MultipartFile file) {
        return inventory.attachImage(id, file);
    }
}
