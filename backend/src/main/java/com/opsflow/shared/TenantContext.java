package com.opsflow.shared;

import java.util.UUID;

public final class TenantContext {

    private static final ThreadLocal<CurrentUser> HOLDER = new ThreadLocal<>();

    private TenantContext() {}

    public static void set(CurrentUser user) {
        HOLDER.set(user);
    }

    public static CurrentUser requireUser() {
        CurrentUser user = HOLDER.get();
        if (user == null) {
            throw ApiException.unauthorized("Sessão inválida ou expirada.");
        }
        return user;
    }

    public static UUID requireTenantId() {
        return requireUser().tenantId();
    }

    public static void clear() {
        HOLDER.remove();
    }

    public record CurrentUser(UUID userId, UUID tenantId, String email, String name, Role role) {}
}
