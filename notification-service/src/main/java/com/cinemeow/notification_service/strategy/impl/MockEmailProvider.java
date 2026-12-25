package com.cinemeow.notification_service.strategy.impl;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.strategy.EmailProviderStrategy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class MockEmailProvider implements EmailProviderStrategy {
    public static final String PROVIDER_NAME = "mock";

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public EmailResponse send(RenderedEmailPayload payload) {
        int htmlLength = payload.htmlContent() != null ? payload.htmlContent().length() : 0;
        log.info("[Provider={}] Mock email -> to={}, subject='{}', htmlLength={}",
                PROVIDER_NAME, payload.recipientEmail(), payload.subject(), htmlLength);
        return EmailResponse.builder()
                .messageResponse("mock-sent")
                .build();
    }
}
