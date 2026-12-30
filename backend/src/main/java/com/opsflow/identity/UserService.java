package com.opsflow.identity;

import com.opsflow.billing.PlanLimits;
import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.Role;
import com.opsflow.shared.TenantContext;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class UserService {

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final PlanLimits planLimits;

    public UserService(UserAccountRepository users, PasswordEncoder passwordEncoder, PlanLimits planLimits) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.planLimits = planLimits;
    }

    @Transactional(readOnly = true)
    public List<UserView> list() {
        UUID tenantId = TenantContext.requireTenantId();
        return users.findByTenantIdOrderByNameAsc(tenantId).stream().map(UserView::from).toList();
    }

    @Transactional
    public UserView invite(InviteRequest request) {
        Access.requireUserAdmin();
        UUID tenantId = TenantContext.requireTenantId();
        planLimits.assertCanAddUser(() -> users.countByTenantIdAndActiveTrue(tenantId));
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw ApiException.conflict("Já existe uma conta com este e-mail.");
        }
        if (request.role() == Role.OWNER) {
            throw ApiException.badRequest("Não é possível convidar outro owner.");
        }
        UserAccount user = new UserAccount(
                UUID.randomUUID(),
                tenantId,
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                request.role(),
                Instant.now()
        );
        users.save(user);
        return UserView.from(user);
    }

    @Transactional
    public UserView update(UUID id, UpdateUserRequest request) {
        Access.requireUserAdmin();
        UUID tenantId = TenantContext.requireTenantId();
        UserAccount user = users.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
        if (user.getRole() == Role.OWNER && request.role() != null && request.role() != Role.OWNER) {
            throw ApiException.badRequest("O owner não pode perder esse papel.");
        }
        if (user.getRole() != Role.OWNER && request.role() == Role.OWNER) {
            throw ApiException.badRequest("Não é possível promover outro usuário a owner.");
        }
        if (request.name() != null && !request.name().isBlank()) {
            user.setName(request.name().trim());
        }
        if (request.role() != null && user.getRole() != Role.OWNER) {
            user.setRole(request.role());
        }
        if (request.active() != null) {
            if (user.getRole() == Role.OWNER && !request.active()) {
                throw ApiException.badRequest("O owner não pode ser desativado.");
            }
            if (request.active() && !user.isActive()) {
                planLimits.assertCanAddUser(() -> users.countByTenantIdAndActiveTrue(tenantId));
            }
            user.setActive(request.active());
        }
        return UserView.from(user);
    }

    public record InviteRequest(
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotNull Role role
    ) {}

    public record UpdateUserRequest(@Size(max = 160) String name, Role role, Boolean active) {}

    public record UserView(UUID id, String name, String email, Role role, boolean active, Instant createdAt) {
        static UserView from(UserAccount user) {
            return new UserView(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.isActive(), user.getCreatedAt());
        }
    }
}
