package ro.utcluj.unihub.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.Date;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ro.utcluj.unihub.model.User;

@Service
public class JwtService {
    static final int MIN_SECRET_BYTES = 32;
    static final String DEVELOPMENT_SECRET = "change-this-development-secret-key-at-least-32-bytes";
    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey key;
    private final Duration expiration;

    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.expiration-minutes}") long minutes) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET is not set. Set it to a random value of at least "
                    + MIN_SECRET_BYTES + " characters, or run with the dev profile for local development.");
        }
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least " + MIN_SECRET_BYTES + " characters long.");
        }
        if (DEVELOPMENT_SECRET.equals(secret)) {
            log.warn("Using the public development JWT key. Set JWT_SECRET before deploying UniHub.");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.expiration = Duration.ofMinutes(minutes);
    }

    public String generate(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("role", user.getRole().name())
                .claim("uid", user.getId())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(expiration)))
                .signWith(key)
                .compact();
    }

    public String extractSubject(String token) {
        return parser().parseSignedClaims(token).getPayload().getSubject();
    }

    private JwtParser parser() {
        return Jwts.parser().verifyWith(key).build();
    }
}
