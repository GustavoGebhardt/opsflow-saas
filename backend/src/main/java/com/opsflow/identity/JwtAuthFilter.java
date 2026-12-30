package com.opsflow.identity;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.TenantContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserAccountRepository users;
    private final JsonMapper mapper;

    public JwtAuthFilter(JwtService jwtService, UserAccountRepository users, JsonMapper mapper) {
        this.jwtService = jwtService;
        this.users = users;
        this.mapper = mapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            String header = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (header != null && header.startsWith("Bearer ")) {
                try {
                    TenantContext.CurrentUser user = currentState(jwtService.parse(header.substring(7)));
                    TenantContext.set(user);
                    var authentication = new UsernamePasswordAuthenticationToken(
                            user,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name()))
                    );
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                } catch (ApiException ex) {
                    writeUnauthorized(response, ex.getMessage());
                    return;
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
        }
    }

    /** The token proves who is calling; whether they are active, and with which role, comes from the database. */
    private TenantContext.CurrentUser currentState(TenantContext.CurrentUser claims) {
        return users.findByIdAndTenantId(claims.userId(), claims.tenantId())
                .filter(UserAccount::isActive)
                .map(user -> new TenantContext.CurrentUser(
                        user.getId(), user.getTenantId(), user.getEmail(), user.getName(), user.getRole()
                ))
                .orElseThrow(() -> ApiException.unauthorized("Sessão inválida ou expirada."));
    }

    private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        mapper.writeValue(response.getOutputStream(), java.util.Map.of(
                "code", "UNAUTHORIZED",
                "message", message,
                "timestamp", java.time.Instant.now().toString()
        ));
    }
}
