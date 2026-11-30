package ro.utcluj.unihub.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Decides which email addresses may register. Only university domains are accepted:
 * the configured domains and their subdomains, plus generic academic domains
 * (.edu, .edu.&lt;country&gt;, .ac.&lt;country&gt;).
 */
@Component
public class InstitutionalEmailPolicy {
    private static final Pattern ACADEMIC_DOMAIN = Pattern.compile("(^|.*\\.)(edu|edu\\.[a-z]{2}|ac\\.[a-z]{2})$");

    private final List<String> allowedDomains;

    public InstitutionalEmailPolicy(@Value("${app.registration.allowed-email-domains}") List<String> allowedDomains) {
        this.allowedDomains = allowedDomains.stream()
                .map(domain -> domain.trim().toLowerCase(Locale.ROOT))
                .filter(domain -> !domain.isEmpty())
                .toList();
    }

    public boolean isAllowed(String email) {
        if (email == null) return false;
        int separator = email.lastIndexOf('@');
        if (separator < 1 || separator == email.length() - 1) return false;
        String domain = email.substring(separator + 1).trim().toLowerCase(Locale.ROOT);
        if (ACADEMIC_DOMAIN.matcher(domain).matches()) return true;
        return allowedDomains.stream().anyMatch(allowed -> domain.equals(allowed) || domain.endsWith("." + allowed));
    }
}
