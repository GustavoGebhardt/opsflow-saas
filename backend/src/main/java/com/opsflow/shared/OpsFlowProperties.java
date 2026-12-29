package com.opsflow.shared;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "opsflow")
public record OpsFlowProperties(
        Jwt jwt,
        Cors cors,
        String publicUrl,
        Demo demo,
        Payments payments,
        Storage storage
) {
    public record Jwt(String secret, int ttlHours) {}

    public record Cors(String origins) {}

    public record Demo(boolean seed) {}

    public record Payments(String provider, String webhookSecret, Stripe stripe) {
        public record Stripe(String secretKey, String webhookSecret, String publishableKey) {}
    }

    public record Storage(String provider, String localDir, S3 s3) {
        public record S3(
                String bucket,
                String region,
                String endpoint,
                boolean pathStyle,
                String accessKey,
                String secretKey
        ) {}
    }
}
