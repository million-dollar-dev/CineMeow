package com.cinemeow.notification_service.strategy.impl;

import com.cinemeow.notification_service.client.BrevoClient;
import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.request.BrevoEmailRequest;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.entity.Recipient;
import com.cinemeow.notification_service.entity.Sender;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import com.cinemeow.notification_service.strategy.EmailProviderStrategy;
import feign.FeignException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BrevoEmailProvider implements EmailProviderStrategy {
    public static final String PROVIDER_NAME = "brevo";

    BrevoClient brevoClient;

    @NonFinal
    @Value("${brevo.api-key:}")
    String apiKey;

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public EmailResponse send(RenderedEmailPayload payload) {
        if (apiKey == null || apiKey.isBlank()) {
            log.error("[Provider={}] Cannot send email to {}: Brevo API key is missing",
                    PROVIDER_NAME, payload.recipientEmail());
            throw new AppException(ErrorCode.CANNOT_SEND_MAIL);
        }

        BrevoEmailRequest brevoRequest = BrevoEmailRequest.builder()
                .sender(Sender.builder()
                        .name(payload.senderName())
                        .email(payload.senderEmail())
                        .build())
                .to(List.of(Recipient.builder()
                        .name(payload.recipientName())
                        .email(payload.recipientEmail())
                        .build()))
                .subject(payload.subject())
                .htmlContent(payload.htmlContent())
                .build();

        try {
            return brevoClient.sendMail(apiKey, brevoRequest);
        } catch (FeignException exception) {
            log.error("[Provider={}] Failed to send email to {}: status={}, body={}, msg={}",
                    PROVIDER_NAME,
                    payload.recipientEmail(),
                    exception.status(),
                    exception.contentUTF8(),
                    exception.getMessage());
            throw new AppException(ErrorCode.CANNOT_SEND_MAIL);
        }
    }
}
