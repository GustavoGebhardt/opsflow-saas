package com.opsflow.dashboard;

import com.opsflow.customers.CustomerService;
import com.opsflow.inventory.InventoryService;
import com.opsflow.orders.SalesOrder;
import com.opsflow.orders.SalesOrderRepository;
import com.opsflow.shared.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DashboardService {

    private final SalesOrderRepository orders;
    private final InventoryService inventory;
    private final CustomerService customers;

    public DashboardService(SalesOrderRepository orders, InventoryService inventory, CustomerService customers) {
        this.orders = orders;
        this.inventory = inventory;
        this.customers = customers;
    }

    @Transactional(readOnly = true)
    public DashboardView load() {
        UUID tenantId = TenantContext.requireTenantId();
        Instant now = Instant.now();
        Instant from30 = now.minus(30, ChronoUnit.DAYS);
        Instant from7 = now.minus(7, ChronoUnit.DAYS);
        long revenue30 = orders.revenueSince(tenantId, from30);
        long revenue7 = orders.revenueSince(tenantId, from7);
        long orders30 = orders.confirmedSince(tenantId, from30).size();
        long lowStock = inventory.countLowStock();
        long customerCount = customers.count();

        Map<LocalDate, long[]> buckets = new LinkedHashMap<>();
        LocalDate start = LocalDate.now(ZoneOffset.UTC).minusDays(13);
        for (int i = 0; i < 14; i++) {
            buckets.put(start.plusDays(i), new long[]{0, 0});
        }
        for (SalesOrder order : orders.confirmedSince(tenantId, start.atStartOfDay().toInstant(ZoneOffset.UTC))) {
            LocalDate day = order.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            long[] bucket = buckets.get(day);
            if (bucket != null) {
                bucket[0] += order.getTotalCents();
                bucket[1] += 1;
            }
        }
        List<TrendPoint> trend = new ArrayList<>();
        buckets.forEach((day, values) -> trend.add(new TrendPoint(day.toString(), values[0], values[1])));

        List<RecentOrder> recent = orders.findTop8ByTenantIdOrderByCreatedAtDesc(tenantId).stream()
                .map(order -> new RecentOrder(
                        order.getId(),
                        order.getNumber(),
                        order.getStatus(),
                        order.getTotalCents(),
                        order.getCreatedAt()
                ))
                .toList();

        return new DashboardView(
                revenue30,
                revenue7,
                orders30,
                lowStock,
                customerCount,
                trend,
                inventory.lowStockAlerts(),
                recent
        );
    }

    public record TrendPoint(String date, long revenueCents, long orders) {}

    public record RecentOrder(UUID id, String number, String status, long totalCents, Instant createdAt) {}

    public record DashboardView(
            long revenue30dCents,
            long revenue7dCents,
            long orders30d,
            long lowStockCount,
            long customerCount,
            List<TrendPoint> trend,
            List<InventoryService.ProductView> lowStock,
            List<RecentOrder> recentOrders
    ) {}
}
