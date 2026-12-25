package com.learning.airline_reservation_system.application.security;

import org.junit.jupiter.api.Test;

import java.time.*;

import static org.junit.jupiter.api.Assertions.*;

class LoginAttemptServiceTest {

    private Instant now = Instant.parse("2026-12-24T10:00:00Z");
    private final LoginAttemptService service = new LoginAttemptService(new Clock() {
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    });

    private void fail(int times) {
        for (int i = 0; i < times; i++) service.failed("key");
    }

    @Test
    void blocksOnlyAfterFiveFailures() {
        fail(4);
        assertFalse(service.isBlocked("key"));
        fail(1);
        assertTrue(service.isBlocked("key"));
        assertFalse(service.isBlocked("another key"));
    }

    @Test
    void unblocksAfterFifteenMinutes() {
        fail(5);
        now = now.plus(Duration.ofMinutes(16));
        assertFalse(service.isBlocked("key"));
    }

    @Test
    void successResetsTheCounter() {
        fail(4);
        service.succeeded("key");
        fail(1);
        assertFalse(service.isBlocked("key"));
    }
}
