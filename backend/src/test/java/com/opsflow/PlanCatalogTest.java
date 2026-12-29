package com.opsflow;

import com.opsflow.billing.PlanCatalog;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PlanCatalogTest {

    @Test
    void growthSitsBetweenStarterAndScale() {
        PlanCatalog catalog = new PlanCatalog();
        assertTrue(catalog.starter().maxProducts() < catalog.growth().maxProducts());
        assertTrue(catalog.growth().maxUsers() < catalog.scale().maxUsers());
        assertEquals(14900, catalog.require("growth").priceCents());
    }
}
