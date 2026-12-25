package com.cinemeow.notification_service.strategy.impl;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SmtpEmailProviderTest {

    @Mock
    private ObjectProvider<JavaMailSender> mailSenderProvider;

    @Mock
    private JavaMailSender mailSender;

    private RenderedEmailPayload samplePayload() {
        return RenderedEmailPayload.builder()
                .senderName("CineMeow")
                .senderEmail("no-reply@cinemeow.vn")
                .recipientName("Hoang Tuan")
                .recipientEmail("user@cinemeow.vn")
                .subject("Vé điện tử")
                .htmlContent("<p>HTML</p>")
                .build();
    }

    @Test
    void send_buildsMimeMessageAndSendsViaJavaMailSender() {
        MimeMessage mimeMessage = new MimeMessage(Session.getDefaultInstance(new Properties()));
        when(mailSenderProvider.getIfAvailable()).thenReturn(mailSender);
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        SmtpEmailProvider provider = new SmtpEmailProvider(mailSenderProvider);
        EmailResponse response = provider.send(samplePayload());

        assertEquals("smtp-sent", response.getMessageResponse());
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void send_throwsWhenJavaMailSenderUnavailable() {
        when(mailSenderProvider.getIfAvailable()).thenReturn(null);

        SmtpEmailProvider provider = new SmtpEmailProvider(mailSenderProvider);
        AppException ex = assertThrows(AppException.class, () -> provider.send(samplePayload()));
        assertEquals(ErrorCode.CANNOT_SEND_MAIL, ex.getErrorCode());
    }

    @Test
    void send_translatesMailExceptionToAppException() {
        MimeMessage mimeMessage = new MimeMessage(Session.getDefaultInstance(new Properties()));
        when(mailSenderProvider.getIfAvailable()).thenReturn(mailSender);
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);
        doThrow(new MailSendException("SMTP down")).when(mailSender).send(mimeMessage);

        SmtpEmailProvider provider = new SmtpEmailProvider(mailSenderProvider);
        AppException ex = assertThrows(AppException.class, () -> provider.send(samplePayload()));
        assertEquals(ErrorCode.CANNOT_SEND_MAIL, ex.getErrorCode());
    }
}
