package com.opsflow.shared;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Calendar days and months as the customer sees them. Instants stay in UTC everywhere else. */
public final class BusinessTime {

    public static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private BusinessTime() {}

    public static LocalDate dayOf(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE);
    }

    public static Instant startOfDay(LocalDate day) {
        return day.atStartOfDay(ZONE).toInstant();
    }

    public static Instant startOfMonth(Instant instant) {
        return startOfDay(dayOf(instant).withDayOfMonth(1));
    }
}
