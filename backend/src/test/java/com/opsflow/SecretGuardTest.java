package com.opsflow;

import com.opsflow.shared.OpsFlowProperties;
import com.opsflow.shared.SecretGuard;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class SecretGuardTest {

    @Test
    void rejectsDefaultSecretsOutsideDemoProfile() {
        SecretGuard guard = new SecretGuard(new MockEnvironment(), properties(
                SecretGuard.DEFAULT_JWT_SECRET,
                SecretGuard.DEFAULT_WEBHOOK_SECRET
        ));
        assertThrows(IllegalStateException.class, guard::verify);
    }

    @Test
    void allowsDefaultSecretsOnDemoProfile() {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("demo");
        SecretGuard guard = new SecretGuard(environment, properties(
                SecretGuard.DEFAULT_JWT_SECRET,
                SecretGuard.DEFAULT_WEBHOOK_SECRET
        ));
        assertDoesNotThrow(guard::verify);
    }

    @Test
    void allowsCustomSecretsWithoutDemoProfile() {
        SecretGuard guard = new SecretGuard(new MockEnvironment(), properties(
                "production-jwt-secret-must-be-long-enough",
                "production-webhook-secret"
        ));
        assertDoesNotThrow(guard::verify);
    }

    private static OpsFlowProperties properties(String jwt, String webhook) {
        return new OpsFlowProperties(
                new OpsFlowProperties.Jwt(jwt, 12),
                new OpsFlowProperties.Cors("http://localhost:3000"),
                "http://localhost:3000",
                new OpsFlowProperties.Demo(false),
                new OpsFlowProperties.Payments(webhook == null ? "simulated" : "simulated", webhook,
                        new OpsFlowProperties.Payments.Stripe("", "", "")),
                new OpsFlowProperties.Storage("local", "./data",
                        new OpsFlowProperties.Storage.S3("bucket", "us-east-1", "", true, "", ""))
        );
    }
}
