package ro.utcluj.unihub.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import ro.utcluj.unihub.model.*;

class JwtServiceTest {
    @Test
    void tokenContainsAuthenticatedUser() {
        JwtService jwt = new JwtService("a-test-secret-key-that-is-longer-than-32-bytes", 30);
        User user = new User("Ana", "Pop", "ana@example.com", "hash", Role.STUDENT);
        assertThat(jwt.extractSubject(jwt.generate(user))).isEqualTo("ana@example.com");
    }

    @Test
    void refusesToStartWithoutSecret() {
        assertThatThrownBy(() -> new JwtService("", 30))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
        assertThatThrownBy(() -> new JwtService(null, 30)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void refusesShortSecret() {
        assertThatThrownBy(() -> new JwtService("too-short", 30))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32");
    }
}
