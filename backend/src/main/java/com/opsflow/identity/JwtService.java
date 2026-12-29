package com.opsflow.identity;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.OpsFlowProperties;
import com.opsflow.shared.Role;
import com.opsflow.shared.TenantContext;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class JwtService {

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getUrlDecoder();

    private final byte[] secret;
    private final int ttlHours;
    private final JsonMapper mapper;

    public JwtService(OpsFlowProperties properties, JsonMapper mapper) {
        String secret = properties.jwt().secret();
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("OPSFLOW_JWT_SECRET must be at least 32 characters");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlHours = properties.jwt().ttlHours();
        this.mapper = mapper;
    }

    public String issue(TenantContext.CurrentUser user) {
        Instant now = Instant.now();
        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", user.userId().toString());
        payload.put("tid", user.tenantId().toString());
        payload.put("email", user.email());
        payload.put("name", user.name());
        payload.put("role", user.role().name());
        payload.put("iat", now.getEpochSecond());
        payload.put("exp", now.plusSeconds(ttlHours * 3600L).getEpochSecond());
        String head = B64.encodeToString(mapper.writeValueAsBytes(header));
        String body = B64.encodeToString(mapper.writeValueAsBytes(payload));
        String signingInput = head + "." + body;
        return signingInput + "." + B64.encodeToString(hmac(signingInput));
    }

    public TenantContext.CurrentUser parse(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                throw ApiException.unauthorized("Sessão inválida ou expirada.");
            }
            String signingInput = parts[0] + "." + parts[1];
            byte[] expected = hmac(signingInput);
            byte[] actual = B64D.decode(parts[2]);
            if (!java.security.MessageDigest.isEqual(expected, actual)) {
                throw ApiException.unauthorized("Sessão inválida ou expirada.");
            }
            JsonNode payload = mapper.readTree(B64D.decode(parts[1]));
            long exp = payload.get("exp").asLong();
            if (Instant.now().getEpochSecond() >= exp) {
                throw ApiException.unauthorized("Sessão inválida ou expirada.");
            }
            return new TenantContext.CurrentUser(
                    UUID.fromString(payload.get("sub").asString()),
                    UUID.fromString(payload.get("tid").asString()),
                    payload.get("email").asString(),
                    payload.get("name").asString(),
                    Role.valueOf(payload.get("role").asString())
            );
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw ApiException.unauthorized("Sessão inválida ou expirada.");
        }
    }

    private byte[] hmac(String input) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign token", ex);
        }
    }
}
