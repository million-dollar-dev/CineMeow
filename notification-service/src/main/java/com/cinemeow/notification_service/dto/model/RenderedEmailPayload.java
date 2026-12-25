package com.cinemeow.notification_service.dto.model;

import lombok.Builder;

/**
 * Provider-agnostic rendered email payload produced by TemplateService
 * and dispatched by {@link com.cinemeow.notification_service.strategy.EmailProviderStrategy}.
 */
@Builder
public record RenderedEmailPayload(
        String senderName,
        String senderEmail,
        String recipientName,
        String recipientEmail,
        String subject,
        String htmlContent
) {}
