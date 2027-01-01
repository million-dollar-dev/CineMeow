package com.cinemeow.auth_service.exception;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DummyAuthController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void accessDenied_returnsStandard403Forbidden() throws Exception {
        mockMvc.perform(get("/test/forbidden"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(403))
                .andExpect(jsonPath("$.error").value("ACCESS_DENIED"));
    }

    @Test
    void unauthenticated_returnsStandard401Unauthorized() throws Exception {
        mockMvc.perform(get("/test/unauthenticated"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(401))
                .andExpect(jsonPath("$.error").value("UNAUTHENTICATED"));
    }

    @RestController
    static class DummyAuthController {
        @GetMapping("/test/forbidden")
        void forbidden() {
            throw new AccessDeniedException("Forbidden");
        }

        @GetMapping("/test/unauthenticated")
        void unauthenticated() {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }
}
