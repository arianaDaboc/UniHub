package ro.utcluj.unihub.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.*;
import org.junit.jupiter.api.Test;
import ro.utcluj.unihub.exception.TooManyRequestsException;

class LoginAttemptServiceTest {
    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-10T10:00:00Z"));
    private final LoginAttemptService attempts = new LoginAttemptService(3, Duration.ofMinutes(15), clock);

    @Test
    void blocksAfterTooManyFailures() {
        failTimes("ana@utcluj.ro", "1.1.1.1", 3);

        assertThatThrownBy(() -> attempts.assertAllowed("ana@utcluj.ro", "1.1.1.1"))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void allowsAttemptsBelowTheLimit() {
        failTimes("ana@utcluj.ro", "1.1.1.1", 2);

        assertThatCode(() -> attempts.assertAllowed("ana@utcluj.ro", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void unblocksAfterLockoutPeriod() {
        failTimes("ana@utcluj.ro", "1.1.1.1", 3);
        clock.advance(Duration.ofMinutes(15));

        assertThatCode(() -> attempts.assertAllowed("ana@utcluj.ro", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void successfulLoginResetsCounter() {
        failTimes("ana@utcluj.ro", "1.1.1.1", 2);
        attempts.recordSuccess("ana@utcluj.ro", "1.1.1.1");
        failTimes("ana@utcluj.ro", "1.1.1.1", 2);

        assertThatCode(() -> attempts.assertAllowed("ana@utcluj.ro", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void countsEachEmailAndClientSeparately() {
        failTimes("ana@utcluj.ro", "1.1.1.1", 3);

        assertThatCode(() -> attempts.assertAllowed("ana@utcluj.ro", "2.2.2.2")).doesNotThrowAnyException();
        assertThatCode(() -> attempts.assertAllowed("ion@utcluj.ro", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void ignoresEmailCase() {
        failTimes("Ana@UTCluj.ro", "1.1.1.1", 3);

        assertThatThrownBy(() -> attempts.assertAllowed("ana@utcluj.ro", "1.1.1.1"))
                .isInstanceOf(TooManyRequestsException.class);
    }

    private void failTimes(String email, String client, int times) {
        for (int i = 0; i < times; i++) attempts.recordFailure(email, client);
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
