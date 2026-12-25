package com.learning.airline_reservation_system.application.security;

import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Slows down password guessing: 5 failures for the same email and address block it for 15 minutes. */
@Service
public class LoginAttemptService {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);

    private record Attempts(int count, Instant last) {
    }

    private final Map<String, Attempts> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginAttemptService() {
        this(Clock.systemUTC());
    }

    LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String key) {
        Attempts attempts = failures.get(key);
        return attempts != null && !expired(attempts) && attempts.count() >= MAX_FAILURES;
    }

    public void failed(String key) {
        failures.values().removeIf(this::expired);
        failures.merge(key, new Attempts(1, clock.instant()),
                (old, fresh) -> new Attempts(old.count() + 1, fresh.last()));
    }

    public void succeeded(String key) {
        failures.remove(key);
    }

    private boolean expired(Attempts attempts) {
        return attempts.last().plus(WINDOW).isBefore(clock.instant());
    }
}
