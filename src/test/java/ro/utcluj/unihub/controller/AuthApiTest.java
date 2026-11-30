package ro.utcluj.unihub.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"app.login.max-failed-attempts=3", "app.storage.uploads-directory=target/test-uploads"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthApiTest {
    @Autowired
    MockMvc mvc;

    @Test
    void registrationRejectsNonUniversityEmail() throws Exception {
        mvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        "{\"firstName\":\"Ana\",\"lastName\":\"Pop\",\"email\":\"ana@my-domain.com\",\"password\":\"Password123!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details").value("Use the email address provided by your university"));
    }

    @Test
    void loginIsBlockedAfterRepeatedFailures() throws Exception {
        mvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        "{\"firstName\":\"Ion\",\"lastName\":\"Pop\",\"email\":\"ion.lockout@student.utcluj.ro\",\"password\":\"Password123!\"}"))
                .andExpect(status().isCreated());
        String wrong = "{\"email\":\"ion.lockout@student.utcluj.ro\",\"password\":\"wrong-password\"}";
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(wrong))
                    .andExpect(status().isUnauthorized());
        }

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ion.lockout@student.utcluj.ro\",\"password\":\"Password123!\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void malformedJsonReturnsBadRequestInsteadOfServerError() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details").value("The request contains invalid values"));
    }
}
