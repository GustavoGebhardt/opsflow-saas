package com.opsflow;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AccountSecurityTest extends AbstractIntegrationTest {

    @Test
    void deactivatingAUserEndsTheOpenSession() {
        String owner = signup("Desliga Sessao");
        String email = uniqueEmail();
        String userId = invite(owner, email, "OPERATOR").get("id").asString();
        String operator = login(email);
        get(operator, "/api/products", 200);

        assertThat(call(HttpMethod.PATCH, owner, "/api/users/" + userId, Map.of("active", false)).status()).isEqualTo(200);

        get(operator, "/api/products", 401);
    }

    @Test
    void aRoleChangeAppliesToTheOpenSession() {
        String owner = signup("Rebaixa Papel");
        String email = uniqueEmail();
        String userId = invite(owner, email, "ADMIN").get("id").asString();
        String admin = login(email);

        call(HttpMethod.PATCH, owner, "/api/users/" + userId, Map.of("role", "VIEWER"));

        post(admin, "/api/customers", Map.of("name", "Nao deve salvar"), 403);
        post(admin, "/api/users", inviteBody(uniqueEmail(), "VIEWER"), 403);
    }

    @Test
    void anAdminCannotPromoteAnyoneToOwner() {
        String owner = signup("Promove Owner");
        String email = uniqueEmail();
        String userId = invite(owner, email, "ADMIN").get("id").asString();

        assertThat(call(HttpMethod.PATCH, login(email), "/api/users/" + userId, Map.of("role", "OWNER")).status())
                .isEqualTo(400);
    }

    @Test
    void reactivatingAUserCountsAgainstThePlanLimit() {
        String owner = signup("Reativa Usuario");
        String first = invite(owner, uniqueEmail(), "VIEWER").get("id").asString();
        invite(owner, uniqueEmail(), "VIEWER");
        call(HttpMethod.PATCH, owner, "/api/users/" + first, Map.of("active", false));
        invite(owner, uniqueEmail(), "VIEWER");

        assertThat(call(HttpMethod.PATCH, owner, "/api/users/" + first, Map.of("active", true)).status()).isEqualTo(402);
    }

    @Test
    void anonymousErrorBodyIsReadableUtf8() {
        assertThat(get(null, "/api/products", 401).get("message").asString()).isEqualTo("Sessão inválida ou expirada.");
    }

    @Test
    void signupAcceptsTheLongestCompanyName() {
        String company = "Comercio de Alimentos ".repeat(8).substring(0, 160);
        String token = signup(company);
        assertThat(get(token, "/api/auth/me", 200).get("companySlug").asString()).hasSizeLessThanOrEqualTo(80);
        signup(company);
    }
}
