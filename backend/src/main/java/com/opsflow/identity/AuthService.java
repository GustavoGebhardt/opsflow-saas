package com.opsflow.identity;

import com.opsflow.billing.BillingService;
import com.opsflow.billing.PlanLimits;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.Role;
import com.opsflow.shared.TenantContext;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    /** The slug column holds 80 characters; the rest is room for the "-2", "-3"... suffix. */
    private static final int MAX_SLUG_BASE = 70;

    private final TenantRepository tenants;
    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final BillingService billingService;
    private final PlanLimits planLimits;

    public AuthService(
            TenantRepository tenants,
            UserAccountRepository users,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            BillingService billingService,
            PlanLimits planLimits
    ) {
        this.tenants = tenants;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.billingService = billingService;
        this.planLimits = planLimits;
    }

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw ApiException.conflict("Já existe uma conta com este e-mail.");
        }
        String slug = uniqueSlug(request.companyName());
        Tenant tenant = new Tenant(
                UUID.randomUUID(),
                request.companyName().trim(),
                slug,
                blankToNull(request.document()),
                "STARTER",
                Instant.now()
        );
        tenants.save(tenant);
        billingService.startStarterSubscription(tenant.getId());
        UserAccount owner = new UserAccount(
                UUID.randomUUID(),
                tenant.getId(),
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                Role.OWNER,
                Instant.now()
        );
        users.save(owner);
        return issue(owner, tenant);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        UserAccount user = users.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("E-mail ou senha inválidos."));
        if (!user.isActive() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("E-mail ou senha inválidos.");
        }
        Tenant tenant = tenants.findById(user.getTenantId())
                .orElseThrow(() -> ApiException.unauthorized("E-mail ou senha inválidos."));
        return issue(user, tenant);
    }

    @Transactional(readOnly = true)
    public MeResponse me() {
        TenantContext.CurrentUser current = TenantContext.requireUser();
        Tenant tenant = tenants.findById(current.tenantId())
                .orElseThrow(() -> ApiException.notFound("Empresa não encontrada."));
        UserAccount user = users.findByIdAndTenantId(current.userId(), current.tenantId())
                .orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
        return mePayload(user, tenant);
    }

    private AuthResponse issue(UserAccount user, Tenant tenant) {
        TenantContext.CurrentUser principal = new TenantContext.CurrentUser(
                user.getId(), tenant.getId(), user.getEmail(), user.getName(), user.getRole()
        );
        return new AuthResponse(jwtService.issue(principal), mePayload(user, tenant));
    }

    private MeResponse mePayload(UserAccount user, Tenant tenant) {
        return new MeResponse(
                user.getId(), user.getName(), user.getEmail(), user.getRole(),
                tenant.getId(), tenant.getName(), tenant.getSlug(), planLimits.currentPlan(tenant.getId()).code()
        );
    }

    private String uniqueSlug(String companyName) {
        String base = Normalizer.normalize(companyName, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (base.length() > MAX_SLUG_BASE) {
            base = base.substring(0, MAX_SLUG_BASE).replaceAll("-$", "");
        }
        if (base.isBlank()) {
            base = "empresa";
        }
        String slug = base;
        int i = 2;
        while (tenants.existsBySlug(slug)) {
            slug = base + "-" + i++;
        }
        return slug;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record SignupRequest(
            @NotBlank @Size(max = 160) String companyName,
            @Size(max = 32) String document,
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 72) String password
    ) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record AuthResponse(String token, MeResponse user) {}

    public record MeResponse(
            UUID id,
            String name,
            String email,
            Role role,
            UUID tenantId,
            String companyName,
            String companySlug,
            String planCode
    ) {}
}
