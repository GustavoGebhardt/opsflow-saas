package com.opsflow;

import com.opsflow.shared.BusinessTime;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class BusinessTimeTest {

    @Test
    void lateEveningBelongsToTheLocalDayAndMonth() {
        Instant lateOnTheLastDay = Instant.parse("2026-12-01T01:30:00Z");

        assertThat(BusinessTime.dayOf(lateOnTheLastDay)).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(BusinessTime.startOfMonth(lateOnTheLastDay)).isEqualTo(Instant.parse("2026-11-01T03:00:00Z"));
    }
}
