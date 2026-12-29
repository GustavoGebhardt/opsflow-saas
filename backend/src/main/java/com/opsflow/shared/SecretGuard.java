package com.opsflow.shared;

import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import java.util.Arrays;
import java.util.Set;

@Component
public class SecretGuard {

    public static final String DEFAULT_JWT_SECRET = "local-demo-only-change-me-use-at-least-32-chars";
    public static final String DEFAULT_WEBHOOK_SECRET = "local-demo-webhook-secret-change-me";
    private static final Set<String> RELAXED_PROFILES = Set.of("demo", "test");

    private final Environment environment;
    private final OpsFlowProperties properties;

    public SecretGuard(Environment environment, OpsFlowProperties properties) {
        this.environment = environment;
        this.properties = properties;
    }

    @PostConstruct
    public void verify() {
        if (relaxed()) {
            return;
        }
        rejectDefault("OPSFLOW_JWT_SECRET", properties.jwt().secret(), DEFAULT_JWT_SECRET);
        rejectDefault("OPSFLOW_WEBHOOK_SECRET", properties.payments().webhookSecret(), DEFAULT_WEBHOOK_SECRET);
    }

    private boolean relaxed() {
        return Arrays.stream(environment.getActiveProfiles()).anyMatch(RELAXED_PROFILES::contains);
    }

    private static void rejectDefault(String name, String value, String demoDefault) {
        if (value == null || value.isBlank() || demoDefault.equals(value)) {
            throw new IllegalStateException(
                    name + " must be set to a non-default value outside the demo and test profiles."
            );
        }
    }
}
