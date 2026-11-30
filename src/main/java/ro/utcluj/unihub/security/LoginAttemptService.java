package ro.utcluj.unihub.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ro.utcluj.unihub.exception.TooManyRequestsException;

/**
 * Blocks sign-in for an email address from a client address after too many failed
 * attempts, for a fixed lockout period. State is kept in memory, so it resets on restart.
 */
@Service
public class LoginAttemptService {
    private final int maxFailedAttempts;
    private final Duration lockout;
    private final Clock clock;
    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();

    @Autowired
    public LoginAttemptService(
            @Value("${app.login.max-failed-attempts}") int maxFailedAttempts,
            @Value("${app.login.lockout-minutes}") long lockoutMinutes) {
        this(maxFailedAttempts, Duration.ofMinutes(lockoutMinutes), Clock.systemUTC());
    }

    LoginAttemptService(int maxFailedAttempts, Duration lockout, Clock clock) {
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockout = lockout;
        this.clock = clock;
    }

    public void assertAllowed(String email, String clientAddress) {
        Instant now = clock.instant();
        Attempts current = attempts.get(key(email, clientAddress));
        if (current == null || current.isExpired(now, lockout)) return;
        if (current.count() >= maxFailedAttempts) {
            long retryAfter = Math.max(
                    1,
                    Duration.between(now, current.windowStart().plus(lockout)).toSeconds());
            throw new TooManyRequestsException(
                    "Too many failed sign-in attempts. Try again in " + Math.max(1, (retryAfter + 59) / 60)
                            + " minutes.",
                    retryAfter);
        }
    }

    public void recordFailure(String email, String clientAddress) {
        Instant now = clock.instant();
        removeExpired(now);
        attempts.merge(
                key(email, clientAddress),
                new Attempts(1, now),
                (old, ignored) -> old.isExpired(now, lockout)
                        ? new Attempts(1, now)
                        : new Attempts(old.count() + 1, old.windowStart()));
    }

    public void recordSuccess(String email, String clientAddress) {
        attempts.remove(key(email, clientAddress));
    }

    private void removeExpired(Instant now) {
        attempts.values().removeIf(entry -> entry.isExpired(now, lockout));
    }

    private static String key(String email, String clientAddress) {
        return (email == null ? "" : email.trim().toLowerCase(Locale.ROOT)) + "|" + clientAddress;
    }

    private record Attempts(int count, Instant windowStart) {
        boolean isExpired(Instant now, Duration lockout) {
            return !now.isBefore(windowStart.plus(lockout));
        }
    }
}
