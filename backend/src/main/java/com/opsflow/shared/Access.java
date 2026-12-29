package com.opsflow.shared;

public final class Access {

    private Access() {}

    public static TenantContext.CurrentUser requireWrite() {
        TenantContext.CurrentUser user = TenantContext.requireUser();
        if (!user.role().canWrite()) {
            throw ApiException.forbidden("Seu perfil é somente leitura.");
        }
        return user;
    }

    public static TenantContext.CurrentUser requireUserAdmin() {
        TenantContext.CurrentUser user = TenantContext.requireUser();
        if (!user.role().canManageUsers()) {
            throw ApiException.forbidden("Apenas owner ou admin podem gerenciar usuários.");
        }
        return user;
    }

    public static TenantContext.CurrentUser requireBillingAdmin() {
        TenantContext.CurrentUser user = TenantContext.requireUser();
        if (!user.role().canManageBilling()) {
            throw ApiException.forbidden("Apenas owner ou admin podem alterar o plano.");
        }
        return user;
    }
}
