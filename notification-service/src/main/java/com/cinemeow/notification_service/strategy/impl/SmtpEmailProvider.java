package com.cinemeow.notification_service.strategy.impl;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import com.cinemeow.notification_service.strategy.EmailProviderStrategy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SmtpEmailProvider implements EmailProviderStrategy {
    public static final String PROVIDER_NAME = "smtp";

    ObjectProvider<JavaMailSender> mailSenderProvider;

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public EmailResponse send(RenderedEmailPayload payload) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            log.error("[Provider={}] Cannot send email to {}: JavaMailSender is not configured",
                    PROVIDER_NAME, payload.recipientEmail());
            throw new AppException(ErrorCode.CANNOT_SEND_MAIL);
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            if (payload.senderName() != null && !payload.senderName().isBlank()) {
                helper.setFrom(payload.senderEmail(), payload.senderName());
            } else {
                helper.setFrom(payload.senderEmail());
            }
            helper.setTo(payload.recipientEmail());
            helper.setSubject(payload.subject());
            helper.setText(payload.htmlContent(), true);

            mailSender.send(message);
            log.info("[Provider={}] Sent email to {} successfully", PROVIDER_NAME, payload.recipientEmail());
            return EmailResponse.builder()
                    .messageResponse("smtp-sent")
                    .build();
        } catch (MailException | MessagingException | UnsupportedEncodingException exception) {
            log.error("[Provider={}] Failed to send email to {}: msg={}",
                    PROVIDER_NAME, payload.recipientEmail(), exception.getMessage(), exception);
            throw new AppException(ErrorCode.CANNOT_SEND_MAIL);
        }
    }
}
