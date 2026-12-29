package com.opsflow;

import com.opsflow.billing.HmacSigner;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HmacSignerTest {

    @Test
    void acceptsMatchingSignatureAndRejectsTampering() {
        String payload = "{\"id\":\"evt_1\",\"type\":\"checkout.paid\"}";
        String signature = HmacSigner.sign("test-webhook-secret", payload);
        assertTrue(HmacSigner.matches("test-webhook-secret", payload, signature));
        assertFalse(HmacSigner.matches("test-webhook-secret", payload + "x", signature));
        assertFalse(HmacSigner.matches("other-secret", payload, signature));
    }
}
