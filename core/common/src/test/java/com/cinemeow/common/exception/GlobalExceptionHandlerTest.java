package com.cinemeow.common.exception;

import com.cinemeow.common.dto.response.BaseResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DummyController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void appException_notFound_returnsStandard404Payload() throws Exception {
        mockMvc.perform(get("/test/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(404))
                .andExpect(jsonPath("$.error").value("MOVIE_NOT_FOUND"))
                .andExpect(jsonPath("$.message").value("Movie not found"));
    }

    @Test
    void appException_conflict_returnsStandard409Payload() throws Exception {
        mockMvc.perform(get("/test/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(409))
                .andExpect(jsonPath("$.error").value("SEAT_NOT_AVAILABLE"));
    }

    @Test
    void validationException_returnsStandard400Payload() throws Exception {
        mockMvc.perform(post("/test/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.data.name").exists());
    }

    @Test
    void parseError_returnsStandard400Payload() throws Exception {
        mockMvc.perform(post("/test/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.error").value("PARSE_ERROR"));
    }

    @Test
    void dataIntegrityDuplicate_returns409Conflict() throws Exception {
        mockMvc.perform(get("/test/duplicate"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(409))
                .andExpect(jsonPath("$.error").value("SHOWTIME_OVERLAPPED"));
    }

    @Test
    void uncaughtException_returns500WithoutLeakingInternalDetail() throws Exception {
        mockMvc.perform(get("/test/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value("Error"))
                .andExpect(jsonPath("$.code").value(500))
                .andExpect(jsonPath("$.error").value("UNCATEGORIZED_EXCEPTION"))
                .andExpect(jsonPath("$.message").value(ErrorCode.UNCATEGORIZED_EXCEPTION.getMessage()));
    }

    @Test
    void successResponse_defaultsToHttp200Code() throws Exception {
        mockMvc.perform(get("/test/ok"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Success"))
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").value("ok"));
    }

    @RestController
    static class DummyController {
        @GetMapping("/test/ok")
        BaseResponse<String> ok() {
            return BaseResponse.<String>builder().data("ok").build();
        }

        @GetMapping("/test/not-found")
        void notFound() {
            throw new AppException(ErrorCode.MOVIE_NOT_FOUND);
        }

        @GetMapping("/test/conflict")
        void conflict() {
            throw new AppException(ErrorCode.SEAT_NOT_AVAILABLE);
        }

        @PostMapping("/test/validate")
        void validate(@Valid @RequestBody DummyRequest request) {
        }

        @GetMapping("/test/duplicate")
        void duplicate() {
            throw new DataIntegrityViolationException("constraint", new RuntimeException("exclude_overlapping_showtimes"));
        }

        @GetMapping("/test/boom")
        void boom() {
            throw new IllegalStateException("secret sql detail");
        }
    }

    record DummyRequest(@NotBlank String name) {
    }
}
