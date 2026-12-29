package com.opsflow.bootstrap;

import com.opsflow.billing.BillingService;
import com.opsflow.billing.PlanCatalog;
import com.opsflow.customers.Customer;
import com.opsflow.customers.CustomerRepository;
import com.opsflow.identity.Tenant;
import com.opsflow.identity.TenantRepository;
import com.opsflow.identity.UserAccount;
import com.opsflow.identity.UserAccountRepository;
import com.opsflow.inventory.Product;
import com.opsflow.inventory.ProductRepository;
import com.opsflow.inventory.StockMovement;
import com.opsflow.inventory.StockMovementRepository;
import com.opsflow.orders.OrderItem;
import com.opsflow.orders.SalesOrder;
import com.opsflow.orders.SalesOrderRepository;
import com.opsflow.shared.OpsFlowProperties;
import com.opsflow.shared.Role;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class DemoDataLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);
    public static final String DEMO_PASSWORD = "Demo@OpsFlow1";

    private final OpsFlowProperties properties;
    private final TenantRepository tenants;
    private final UserAccountRepository users;
    private final ProductRepository products;
    private final StockMovementRepository movements;
    private final CustomerRepository customers;
    private final SalesOrderRepository orders;
    private final BillingService billing;
    private final PasswordEncoder passwordEncoder;

    public DemoDataLoader(
            OpsFlowProperties properties,
            TenantRepository tenants,
            UserAccountRepository users,
            ProductRepository products,
            StockMovementRepository movements,
            CustomerRepository customers,
            SalesOrderRepository orders,
            BillingService billing,
            PasswordEncoder passwordEncoder
    ) {
        this.properties = properties;
        this.tenants = tenants;
        this.users = users;
        this.products = products;
        this.movements = movements;
        this.customers = customers;
        this.orders = orders;
        this.billing = billing;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.demo().seed()) {
            return;
        }
        if (tenants.findBySlug("casa-norte").isPresent()) {
            log.info("Demo data already present");
            return;
        }
        seedCasaNorte();
        seedAtelie();
        log.info("Demo data loaded. Login: ana.souza@casanorte.demo / {}", DEMO_PASSWORD);
    }

    private void seedCasaNorte() {
        Instant now = Instant.now();
        Tenant tenant = new Tenant(UUID.randomUUID(), "Casa Norte Distribuidora", "casa-norte", "12.345.678/0001-90", PlanCatalog.GROWTH, now.minus(80, ChronoUnit.DAYS));
        tenants.save(tenant);
        billing.startStarterSubscription(tenant.getId());
        billing.assignPlan(tenant.getId(), PlanCatalog.GROWTH);

        UserAccount owner = user(tenant.getId(), "Ana Souza", "ana.souza@casanorte.demo", Role.OWNER, now);
        user(tenant.getId(), "Bruno Lima", "bruno.lima@casanorte.demo", Role.OPERATOR, now);
        user(tenant.getId(), "Clara Mendes", "clara.mendes@casanorte.demo", Role.VIEWER, now);
        user(tenant.getId(), "Diego Alves", "diego.alves@casanorte.demo", Role.ADMIN, now);

        List<Product> catalog = List.of(
                product(tenant.getId(), "CAF-500", "Café torrado 500g", "Pacote", 1890, 1120, 42, 20, now),
                product(tenant.getId(), "ACR-001", "Açúcar cristal 1kg", "Pacote", 490, 280, 18, 24, now),
                product(tenant.getId(), "OLE-900", "Óleo de soja 900ml", "Unidade", 790, 510, 64, 18, now),
                product(tenant.getId(), "ARZ-005", "Arroz tipo 1 5kg", "Pacote", 2490, 1680, 31, 12, now),
                product(tenant.getId(), "FEJ-001", "Feijão carioca 1kg", "Pacote", 890, 540, 9, 16, now),
                product(tenant.getId(), "DET-500", "Detergente neutro 500ml", "Unidade", 320, 170, 120, 30, now),
                product(tenant.getId(), "PAP-012", "Papel higiênico 12 rolos", "Fardo", 2190, 1410, 14, 10, now),
                product(tenant.getId(), "SAB-200", "Sabão em pó 1,6kg", "Caixa", 1890, 1210, 27, 12, now),
                product(tenant.getId(), "LEI-001", "Leite integral 1L", "Unidade", 560, 390, 8, 20, now),
                product(tenant.getId(), "MAC-500", "Macarrão espaguete 500g", "Pacote", 450, 260, 55, 18, now),
                product(tenant.getId(), "MOL-340", "Molho de tomate 340g", "Unidade", 390, 210, 73, 20, now),
                product(tenant.getId(), "BIS-140", "Biscoito cream cracker 140g", "Pacote", 350, 190, 11, 15, now)
        );
        products.saveAll(catalog);
        catalog.forEach(p -> movements.save(new StockMovement(
                UUID.randomUUID(), tenant.getId(), p.getId(), "IN", p.getStockQuantity(), p.getStockQuantity(),
                "Carga inicial de demonstração", null, null, owner.getId(), now.minus(40, ChronoUnit.DAYS)
        )));

        List<Customer> roster = List.of(
                customer(tenant.getId(), "Mercado São Bento", "compras@saobento.demo", "11 98811-2200", "23.111.222/0001-10", "São Paulo", "SP", now),
                customer(tenant.getId(), "Padaria Aurora", "aurora@padaria.demo", "11 97722-3311", "23.111.222/0001-11", "Guarulhos", "SP", now),
                customer(tenant.getId(), "Empório Vila Clara", "vila.clara@emporio.demo", "19 98800-1200", "23.111.222/0001-12", "Campinas", "SP", now),
                customer(tenant.getId(), "Mercearia do Porto", "porto@mercearia.demo", "13 99120-4411", "23.111.222/0001-13", "Santos", "SP", now),
                customer(tenant.getId(), "Hotel Serra Azul", "compras@serraazul.demo", "12 98870-1001", "23.111.222/0001-14", "Campos do Jordão", "SP", now),
                customer(tenant.getId(), "Cantina da Estação", "estacao@cantina.demo", "11 97654-8899", "23.111.222/0001-15", "São Paulo", "SP", now),
                customer(tenant.getId(), "Rede Bom Preço", "loja@bompreco.demo", "11 96543-2211", "23.111.222/0001-16", "Osasco", "SP", now),
                customer(tenant.getId(), "Quitanda Central", "central@quitanda.demo", "11 95432-1100", "23.111.222/0001-17", "São Paulo", "SP", now)
        );
        customers.saveAll(roster);

        seedOrders(tenant.getId(), owner.getId(), roster, catalog, now);
    }

    private void seedOrders(UUID tenantId, UUID userId, List<Customer> roster, List<Product> catalog, Instant now) {
        record Line(int productIndex, int qty) {}
        record Spec(int customer, int daysAgo, String status, List<Line> lines) {}
        List<Spec> specs = List.of(
                new Spec(6, 14, "CANCELLED", List.of(new Line(8, 2))),
                new Spec(0, 13, "FULFILLED", List.of(new Line(0, 6), new Line(3, 4))),
                new Spec(1, 12, "FULFILLED", List.of(new Line(2, 10), new Line(5, 12))),
                new Spec(2, 11, "FULFILLED", List.of(new Line(1, 8), new Line(4, 5))),
                new Spec(3, 10, "CONFIRMED", List.of(new Line(6, 3), new Line(7, 2))),
                new Spec(4, 9, "FULFILLED", List.of(new Line(8, 12), new Line(9, 8))),
                new Spec(5, 8, "FULFILLED", List.of(new Line(10, 10), new Line(11, 6))),
                new Spec(6, 7, "CONFIRMED", List.of(new Line(0, 4), new Line(2, 6))),
                new Spec(7, 6, "FULFILLED", List.of(new Line(3, 3), new Line(5, 8))),
                new Spec(0, 5, "FULFILLED", List.of(new Line(7, 4), new Line(9, 5))),
                new Spec(1, 4, "CONFIRMED", List.of(new Line(4, 3), new Line(8, 6))),
                new Spec(2, 3, "FULFILLED", List.of(new Line(1, 5), new Line(10, 7))),
                new Spec(3, 2, "DRAFT", List.of(new Line(0, 2), new Line(6, 1))),
                new Spec(4, 1, "CONFIRMED", List.of(new Line(2, 4), new Line(11, 3))),
                new Spec(5, 0, "DRAFT", List.of(new Line(3, 2), new Line(5, 4)))
        );
        int n = 1;
        for (Spec spec : specs) {
            Instant created = now.minus(spec.daysAgo(), ChronoUnit.DAYS).minus(3, ChronoUnit.HOURS);
            SalesOrder order = new SalesOrder(
                    UUID.randomUUID(), tenantId, roster.get(spec.customer()).getId(),
                    "PED-%04d".formatted(n++), "Pedido de demonstração", userId, created
            );
            List<OrderItem> items = new ArrayList<>();
            for (Line line : spec.lines()) {
                Product product = catalog.get(line.productIndex());
                items.add(new OrderItem(
                        UUID.randomUUID(), tenantId, order, product.getId(), product.getName(),
                        product.getSku(), line.qty(), product.getPriceCents()
                ));
            }
            order.replaceItems(items);
            if ("CONFIRMED".equals(spec.status()) || "FULFILLED".equals(spec.status())) {
                order.confirm();
            }
            if ("FULFILLED".equals(spec.status())) {
                order.fulfill();
            }
            if ("CANCELLED".equals(spec.status())) {
                order.cancel();
            }
            orders.save(order);
        }
    }

    private void seedAtelie() {
        Instant now = Instant.now();
        Tenant tenant = new Tenant(UUID.randomUUID(), "Ateliê Horizonte", "atelie-horizonte", "98.765.432/0001-10", PlanCatalog.STARTER, now.minus(20, ChronoUnit.DAYS));
        tenants.save(tenant);
        billing.startStarterSubscription(tenant.getId());
        user(tenant.getId(), "Marina Costa", "marina.costa@ateliehorizonte.demo", Role.OWNER, now);
        products.save(product(tenant.getId(), "VEL-001", "Vela aromática 180g", "Unidade", 4200, 1800, 16, 6, now));
        customers.save(customer(tenant.getId(), "Loja Flor de Lis", "flor@lis.demo", "21 98888-1010", "98.111.222/0001-10", "Rio de Janeiro", "RJ", now));
    }

    private UserAccount user(UUID tenantId, String name, String email, Role role, Instant now) {
        UserAccount account = new UserAccount(UUID.randomUUID(), tenantId, name, email, passwordEncoder.encode(DEMO_PASSWORD), role, now);
        return users.save(account);
    }

    private Product product(UUID tenantId, String sku, String name, String unit, long price, long cost, int stock, int threshold, Instant now) {
        return new Product(UUID.randomUUID(), tenantId, sku, name, name, unit, price, cost, stock, threshold, now);
    }

    private Customer customer(UUID tenantId, String name, String email, String phone, String document, String city, String state, Instant now) {
        return new Customer(UUID.randomUUID(), tenantId, name, email, phone, document, city, state, "Cliente fictício de demonstração.", now);
    }
}
