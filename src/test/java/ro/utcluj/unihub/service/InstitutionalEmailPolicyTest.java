package ro.utcluj.unihub.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class InstitutionalEmailPolicyTest {
    private final InstitutionalEmailPolicy policy =
            new InstitutionalEmailPolicy(List.of("utcluj.ro", "ase.ro", "unibuc.ro"));

    @Test
    void acceptsConfiguredUniversityDomainsAndTheirSubdomains() {
        assertThat(policy.isAllowed("student@utcluj.ro")).isTrue();
        assertThat(policy.isAllowed("student@student.utcluj.ro")).isTrue();
        assertThat(policy.isAllowed("student@stud.ase.ro")).isTrue();
        assertThat(policy.isAllowed("student@edu.unibuc.ro")).isTrue();
        assertThat(policy.isAllowed("Student@UTCLUJ.RO")).isTrue();
    }

    @Test
    void acceptsGenericAcademicDomains() {
        assertThat(policy.isAllowed("student@mit.edu")).isTrue();
        assertThat(policy.isAllowed("student@ox.ac.uk")).isTrue();
        assertThat(policy.isAllowed("student@uni.edu.au")).isTrue();
    }

    @Test
    void rejectsPersonalAndUnknownDomains() {
        assertThat(policy.isAllowed("student@gmail.com")).isFalse();
        assertThat(policy.isAllowed("student@yahoo.com")).isFalse();
        assertThat(policy.isAllowed("someone@my-own-domain.com")).isFalse();
    }

    @Test
    void rejectsLookalikeDomains() {
        assertThat(policy.isAllowed("student@fakeutcluj.ro")).isFalse();
        assertThat(policy.isAllowed("student@utcluj.ro.evil.com")).isFalse();
        assertThat(policy.isAllowed("student@notedu")).isFalse();
    }

    @Test
    void rejectsMalformedAddresses() {
        assertThat(policy.isAllowed("utcluj.ro")).isFalse();
        assertThat(policy.isAllowed("@utcluj.ro")).isFalse();
        assertThat(policy.isAllowed("student@")).isFalse();
        assertThat(policy.isAllowed(null)).isFalse();
    }
}
