package com.cinemeow.notification_service.strategy.impl;

import com.cinemeow.notification_service.client.BrevoClient;
import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.request.BrevoEmailRequest;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import feign.FeignException;
import feign.Request;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BrevoEmailProviderTest {

    @Mock
    private BrevoClient brevoClient;

    @InjectMocks
    private BrevoEmailProvider brevoEmailProvider;

    private RenderedEmailPayload samplePayload() {
        return RenderedEmailPayload.builder()
                .senderName("CineMeow")
                .senderEmail("no-reply@cinemeow.vn")
                .recipientName("Hoang Tuan")
                .recipientEmail("user@cinemeow.vn")
                .subject("Vé điện tử")
                .htmlContent("<html>Ticket</html>")
                .build();
    }

    @Test
    void send_mapsPayloadAndCallsBrevoClient() {
        ReflectionTestUtils.setField(brevoEmailProvider, "apiKey", "xkeysib-test-key");
        when(brevoClient.sendMail(eq("xkeysib-test-key"), any(BrevoEmailRequest.class)))
                .thenReturn(EmailResponse.builder().messageResponse("msg-1").build());

        EmailResponse response = brevoEmailProvider.send(samplePayload());

        assertEquals("msg-1", response.getMessageResponse());
        ArgumentCaptor<BrevoEmailRequest> captor = ArgumentCaptor.forClass(BrevoEmailRequest.class);
        verify(brevoClient).sendMail(eq("xkeysib-test-key"), captor.capture());
        assertEquals("user@cinemeow.vn", captor.getValue().getTo().getFirst().getEmail());
        assertEquals("Vé điện tử", captor.getValue().getSubject());
    }

    @Test
    void send_throwsWhenApiKeyMissing() {
        ReflectionTestUtils.setField(brevoEmailProvider, "apiKey", " ");

        AppException ex = assertThrows(AppException.class, () -> brevoEmailProvider.send(samplePayload()));
        assertEquals(ErrorCode.CANNOT_SEND_MAIL, ex.getErrorCode());
        verifyNoInteractions(brevoClient);
    }

    @Test
    void send_translatesFeignExceptionToAppException() {
        ReflectionTestUtils.setField(brevoEmailProvider, "apiKey", "xkeysib-test-key");
        Request req = Request.create(Request.HttpMethod.POST, "https://api.brevo.com/v3/smtp/email",
                Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
        when(brevoClient.sendMail(eq("xkeysib-test-key"), any()))
                .thenThrow(new FeignException.Unauthorized("Unauthorized", req, "{\"code\":\"unauthorized\"}".getBytes(StandardCharsets.UTF_8), null));

        AppException ex = assertThrows(AppException.class, () -> brevoEmailProvider.send(samplePayload()));
        assertEquals(ErrorCode.CANNOT_SEND_MAIL, ex.getErrorCode());
    }
}
