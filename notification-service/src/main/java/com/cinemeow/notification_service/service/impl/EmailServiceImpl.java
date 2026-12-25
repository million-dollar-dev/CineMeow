package com.cinemeow.notification_service.service.impl;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.request.SendMailRequest;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.service.EmailService;
import com.cinemeow.notification_service.service.TemplateService;
import com.cinemeow.notification_service.strategy.EmailProviderDispatcher;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class EmailServiceImpl implements EmailService {
    TemplateService templateService;
    EmailProviderDispatcher emailProviderDispatcher;

    @NonFinal
    @Value("${brevo.sender-name:Cinemeow}")
    String senderName;

    @NonFinal
    @Value("${brevo.sender-email:hoangtunqs134@gmail.com}")
    String senderEmail;

    @Override
    public EmailResponse sendMail(SendMailRequest request) {
        String resolvedSubject = templateService.resolveSubject(
                request.getTemplateName(), request.getSubject());

        Map<String, Object> templateData = request.getData() != null
                ? new HashMap<>(request.getData())
                : new HashMap<>();
        templateData.putIfAbsent("subject", resolvedSubject);

        String htmlContent = templateService.buildEmailTemplate(
                request.getTemplateName(), templateData);

        String recipientName = request.getTo() != null ? request.getTo().getName() : null;
        String recipientEmail = request.getTo() != null ? request.getTo().getEmail() : null;

        RenderedEmailPayload payload = RenderedEmailPayload.builder()
                .senderName(senderName)
                .senderEmail(senderEmail)
                .recipientName(recipientName)
                .recipientEmail(recipientEmail)
                .subject(resolvedSubject)
                .htmlContent(htmlContent)
                .build();

        return emailProviderDispatcher.dispatch(payload);
    }
}
