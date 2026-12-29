package com.opsflow;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModulithVerificationTest {

    @Test
    void verifiesModuleBoundaries() {
        ApplicationModules.of(OpsFlowApplication.class).verify();
    }
}
