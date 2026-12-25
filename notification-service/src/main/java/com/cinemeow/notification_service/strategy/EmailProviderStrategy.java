package com.cinemeow.notification_service.strategy;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;

/**
 * Strategy contract for concrete email transport providers (e.g. brevo, smtp, mock).
 */
public interface EmailProviderStrategy {
    String providerName();

    EmailResponse send(RenderedEmailPayload payload);
}
