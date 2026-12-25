package com.cinemeow.notification_service.strategy;

import com.cinemeow.notification_service.config.NotificationMailProperties;
import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.exception.AppException;
import com.cinemeow.notification_service.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Selects the configured active {@link EmailProviderStrategy} in Phase 1.
 * Will be extended in Phase 2 to walk primary + fallback chains automatically.
 */
@Slf4j
@Component
public class EmailProviderDispatcher {
    private final Map<String, EmailProviderStrategy> strategies;
    private final NotificationMailProperties mailProperties;

    public EmailProviderDispatcher(List<EmailProviderStrategy> strategyList, NotificationMailProperties mailProperties) {
        this.strategies = strategyList.stream()
                .collect(Collectors.toUnmodifiableMap(
                        strategy -> normalizeKey(strategy.providerName()),
                        Function.identity(),
                        (existing, replacement) -> existing
                ));
        this.mailProperties = mailProperties;
    }

    public EmailResponse dispatch(RenderedEmailPayload payload) {
        String providerKey = normalizeKey(mailProperties.getPrimaryProvider());
        EmailProviderStrategy strategy = strategies.get(providerKey);
        if (strategy == null) {
            log.error("[EmailDispatcher] Unknown primary-provider='{}'. Available providers={}", mailProperties.getPrimaryProvider(), strategies.keySet());
            throw new AppException(ErrorCode.CANNOT_SEND_MAIL);
        }

        log.debug("[EmailDispatcher] Routing email for {} via strategy '{}'", payload.recipientEmail(), strategy.providerName());
        return strategy.send(payload);
    }

    private String normalizeKey(String name) {
        return name == null ? "" : name.trim().toLowerCase(Locale.ROOT);
    }
}
