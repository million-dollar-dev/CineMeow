package com.cinemeow.notification_service.strategy;

import com.cinemeow.notification_service.config.NotificationMailProperties;
import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import com.cinemeow.notification_service.strategy.impl.MockEmailProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmailProviderDispatcherTest {

    @Mock
    private EmailProviderStrategy brevoProvider;

    @Mock
    private EmailProviderStrategy smtpProvider;

    private RenderedEmailPayload samplePayload() {
        return RenderedEmailPayload.builder()
                .senderName("CineMeow")
                .senderEmail("no-reply@cinemeow.vn")
                .recipientName("Hoang Tuan")
                .recipientEmail("user@cinemeow.vn")
                .subject("Test")
                .htmlContent("<p>Hi</p>")
                .build();
    }

    @Test
    void dispatch_routesToConfiguredPrimaryProvider() {
        when(brevoProvider.providerName()).thenReturn("brevo");
        when(smtpProvider.providerName()).thenReturn("smtp");
        NotificationMailProperties props = new NotificationMailProperties();
        props.setPrimaryProvider("SMTP");

        EmailProviderDispatcher dispatcher = new EmailProviderDispatcher(
                List.of(brevoProvider, smtpProvider, new MockEmailProvider()),
                props
        );

        RenderedEmailPayload payload = samplePayload();
        when(smtpProvider.send(payload)).thenReturn(EmailResponse.builder().messageResponse("smtp-sent").build());

        EmailResponse response = dispatcher.dispatch(payload);

        assertEquals("smtp-sent", response.getMessageResponse());
        verify(smtpProvider).send(payload);
        verify(brevoProvider, never()).send(any());
    }

    @Test
    void dispatch_routesToMockProvider() {
        NotificationMailProperties props = new NotificationMailProperties();
        props.setPrimaryProvider("mock");

        EmailProviderDispatcher dispatcher = new EmailProviderDispatcher(
                List.of(new MockEmailProvider()),
                props
        );

        EmailResponse response = dispatcher.dispatch(samplePayload());
        assertEquals("mock-sent", response.getMessageResponse());
    }

    @Test
    void dispatch_throwsWhenPrimaryProviderUnknown() {
        when(brevoProvider.providerName()).thenReturn("brevo");
        NotificationMailProperties props = new NotificationMailProperties();
        props.setPrimaryProvider("sendgrid");

        EmailProviderDispatcher dispatcher = new EmailProviderDispatcher(
                List.of(brevoProvider),
                props
        );

        AppException ex = assertThrows(AppException.class, () -> dispatcher.dispatch(samplePayload()));
        assertEquals(ErrorCode.CANNOT_SEND_MAIL, ex.getErrorCode());
    }
}
