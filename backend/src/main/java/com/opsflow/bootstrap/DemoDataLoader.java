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
        billing.recordPaidCheckout(tenant.getId(), PlanCatalog.GROWTH, "PIX", now.minus(52, ChronoUnit.DAYS));
        billing.assignPlan(tenant.getId(), PlanCatalog.GROWTH);

        UserAccount owner = user(tenant.getId(), "Ana Souza", "ana.souza@casanorte.demo", Role.OWNER, now);
        user(tenant.getId(), "Bruno Lima", "bruno.lima@casanorte.demo", Role.OPERATOR, now);
        user(tenant.getId(), "Clara Mendes", "clara.mendes@casanorte.demo", Role.VIEWER, now);
        user(tenant.getId(), "Diego Alves", "diego.alves@casanorte.demo", Role.ADMIN, now);

        List<Product> catalog = List.of(
                product(tenant.getId(), "CAF-500", "Café torrado 500g", "Pacote", 1890, 1120, 420, 80, now),
                product(tenant.getId(), "ACR-001", "Açúcar cristal 1kg", "Pacote", 490, 280, 86, 120, now),
                product(tenant.getId(), "OLE-900", "Óleo de soja 900ml", "Unidade", 790, 510, 640, 90, now),
                product(tenant.getId(), "ARZ-005", "Arroz tipo 1 5kg", "Pacote", 2490, 1680, 310, 60, now),
                product(tenant.getId(), "FEJ-001", "Feijão carioca 1kg", "Pacote", 890, 540, 54, 90, now),
                product(tenant.getId(), "DET-500", "Detergente neutro 500ml", "Unidade", 320, 170, 1200, 150, now),
                product(tenant.getId(), "PAP-012", "Papel higiênico 12 rolos", "Fardo", 2190, 1410, 140, 40, now),
                product(tenant.getId(), "SAB-200", "Sabão em pó 1,6kg", "Caixa", 1890, 1210, 270, 50, now),
                product(tenant.getId(), "LEI-001", "Leite integral 1L", "Unidade", 560, 390, 48, 160, now),
                product(tenant.getId(), "MAC-500", "Macarrão espaguete 500g", "Pacote", 450, 260, 550, 80, now),
                product(tenant.getId(), "MOL-340", "Molho de tomate 340g", "Unidade", 390, 210, 730, 90, now),
                product(tenant.getId(), "BIS-140", "Biscoito cream cracker 140g", "Pacote", 350, 190, 72, 110, now),
                product(tenant.getId(), "FAR-001", "Farinha de trigo 1kg", "Pacote", 520, 310, 480, 70, now),
                product(tenant.getId(), "SAL-001", "Sal refinado 1kg", "Pacote", 280, 140, 390, 60, now)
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
                customer(tenant.getId(), "Quitanda Central", "central@quitanda.demo", "11 95432-1100", "23.111.222/0001-17", "São Paulo", "SP", now),
                customer(tenant.getId(), "Atacado Lapa", "compras@atacadolapa.demo", "11 94421-3300", "23.111.222/0001-18", "São Paulo", "SP", now),
                customer(tenant.getId(), "Mercado Jardim Europa", "europa@mercado.demo", "11 93310-2288", "23.111.222/0001-19", "São Paulo", "SP", now),
                customer(tenant.getId(), "Padaria Trigo Novo", "trigo@padaria.demo", "19 97711-4500", "23.111.222/0001-20", "Campinas", "SP", now),
                customer(tenant.getId(), "Restaurante Maré Alta", "compras@marealta.demo", "13 98820-6711", "23.111.222/0001-21", "Santos", "SP", now),
                customer(tenant.getId(), "Hotel Vale Verde", "compras@valeverde.demo", "12 98110-9090", "23.111.222/0001-22", "Campos do Jordão", "SP", now),
                customer(tenant.getId(), "Empório Bela Vista", "bela@emporio.demo", "11 96654-1200", "23.111.222/0001-23", "Santo André", "SP", now),
                customer(tenant.getId(), "Minimercado da Praça", "praca@mini.demo", "11 95543-7788", "23.111.222/0001-24", "Guarulhos", "SP", now),
                customer(tenant.getId(), "Casa de Carnes União", "uniao@carnes.demo", "19 98870-3344", "23.111.222/0001-25", "Piracicaba", "SP", now),
                customer(tenant.getId(), "Supermercado Horizonte", "horizonte@super.demo", "11 92211-5566", "23.111.222/0001-26", "Osasco", "SP", now),
                customer(tenant.getId(), "Buffet Estação Norte", "norte@buffet.demo", "11 91100-4477", "23.111.222/0001-27", "São Paulo", "SP", now),
                customer(tenant.getId(), "Mercearia São Jorge", "jorge@mercearia.demo", "13 97700-2211", "23.111.222/0001-28", "São Vicente", "SP", now),
                customer(tenant.getId(), "Padaria Pão da Serra", "serra@padaria.demo", "12 98812-1010", "23.111.222/0001-29", "Taubaté", "SP", now),
                customer(tenant.getId(), "Mercado Ribeira", "ribeira@mercado.demo", "15 99120-8080", "23.111.222/0001-30", "Sorocaba", "SP", now),
                customer(tenant.getId(), "Empório do Lago", "lago@emporio.demo", "19 98220-1919", "23.111.222/0001-31", "Jundiaí", "SP", now)
        );
        customers.saveAll(roster);
        seedOrders(tenant.getId(), owner.getId(), roster, catalog, now);
    }

    private void seedOrders(UUID tenantId, UUID userId, List<Customer> roster, List<Product> catalog, Instant now) {
        int n = 1;
        for (int daysAgo = 29; daysAgo >= 0; daysAgo--) {
            int daily = daysAgo % 4 == 0 ? 3 : 2;
            for (int slot = 0; slot < daily; slot++) {
                String status = statusFor(daysAgo, slot);
                Instant created = now.minus(daysAgo, ChronoUnit.DAYS).minus(2L + (daily - 1 - slot), ChronoUnit.HOURS);
                Customer customer = roster.get((daysAgo * 3 + slot) % roster.size());
                SalesOrder order = new SalesOrder(
                        UUID.randomUUID(), tenantId, customer.getId(),
                        "PED-%04d".formatted(n), "Pedido de demonstração", userId, created
                );
                List<OrderItem> items = new ArrayList<>();
                int lines = 2 + ((daysAgo + slot) % 3);
                for (int line = 0; line < lines; line++) {
                    Product product = catalog.get((n + line * 3) % catalog.size());
                    int qty = 18 + ((n + line) % 9) * 6;
                    items.add(new OrderItem(
                            UUID.randomUUID(), tenantId, order, product.getId(), product.getName(),
                            product.getSku(), qty, product.getPriceCents()
                    ));
                }
                order.replaceItems(items);
                if ("CONFIRMED".equals(status) || "FULFILLED".equals(status)) {
                    order.confirm();
                }
                if ("FULFILLED".equals(status)) {
                    order.fulfill();
                }
                if ("CANCELLED".equals(status)) {
                    order.cancel();
                }
                orders.save(order);
                n++;
            }
        }
    }

    private static String statusFor(int daysAgo, int slot) {
        if (daysAgo == 0 && slot == 2) {
            return "DRAFT";
        }
        if (daysAgo == 1 && slot == 1) {
            return "DRAFT";
        }
        if (daysAgo == 2 && slot == 0) {
            return "CONFIRMED";
        }
        if (daysAgo == 4 && slot == 1) {
            return "CONFIRMED";
        }
        if (daysAgo == 9 && slot == 0) {
            return "CANCELLED";
        }
        if (daysAgo <= 3) {
            return "CONFIRMED";
        }
        return "FULFILLED";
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
