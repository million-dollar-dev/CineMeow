package com.cinemeow.notification_service.service.impl;

import com.cinemeow.notification_service.config.EmailBrandProperties;
import com.cinemeow.notification_service.enums.EmailTemplateType;
import com.cinemeow.notification_service.helper.EmailFormatUtils;
import com.cinemeow.notification_service.service.TemplateService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.time.Year;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TemplateServiceImpl implements TemplateService {
    TemplateEngine templateEngine;
    EmailBrandProperties brandProperties;

    @Override
    public String buildEmailTemplate(String templateName, Map<String, Object> variables) {
        String resolvedTemplate = EmailTemplateType.fromKey(templateName)
                .map(EmailTemplateType::getTemplatePath)
                .orElse(templateName);

        Map<String, Object> enriched = enrichVariables(variables);

        Context context = new Context(Locale.forLanguageTag("vi-VN"));
        context.setVariables(enriched);
        return templateEngine.process(resolvedTemplate, context);
    }

    @Override
    public String resolveSubject(String templateName, String requestedSubject) {
        if (requestedSubject != null && !requestedSubject.isBlank()) {
            return requestedSubject;
        }
        return EmailTemplateType.fromKey(templateName)
                .map(EmailTemplateType::getDefaultSubject)
                .orElse("Thông báo từ " + brandProperties.getName());
    }

    private Map<String, Object> enrichVariables(Map<String, Object> variables) {
        Map<String, Object> model = variables == null ? new HashMap<>() : new HashMap<>(variables);

        model.putIfAbsent("brandName", brandProperties.getName());
        model.putIfAbsent("brandHotline", brandProperties.getHotline());
        model.putIfAbsent("brandEmail", brandProperties.getSupportEmail());
        model.putIfAbsent("brandWebsite", brandProperties.getWebsiteUrl());
        model.putIfAbsent("brandWebsiteLabel", brandProperties.getWebsiteLabel());
        model.putIfAbsent("myTicketsUrl", brandProperties.getMyTicketsUrl());
        model.putIfAbsent("transactionsUrl", brandProperties.getTransactionsUrl());
        model.putIfAbsent("currentYear", Year.now().getValue());

        if (!model.containsKey("totalPriceFormatted") && model.containsKey("totalPrice")) {
            model.put("totalPriceFormatted", EmailFormatUtils.formatVnd(model.get("totalPrice")));
        }
        if (!model.containsKey("refundAmountFormatted") && model.containsKey("refundAmount")) {
            model.put("refundAmountFormatted", EmailFormatUtils.formatVnd(model.get("refundAmount")));
        }
        if (!model.containsKey("startTimeFormatted") && model.containsKey("startTime")) {
            model.put("startTimeFormatted", EmailFormatUtils.formatShowtime(model.get("startTime")));
        }
        if (!model.containsKey("seatCount") && model.get("seats") instanceof String seatsStr && !seatsStr.isBlank()) {
            long count = Arrays.stream(seatsStr.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .count();
            if (count > 0) {
                model.put("seatCount", count);
            }
        }
        if (!model.containsKey("fnbDisplayItems") && model.get("fnbItems") instanceof Collection<?> items) {
            model.put("fnbDisplayItems", normalizeFnbItems(items));
        }
        return model;
    }

    private List<String> normalizeFnbItems(Collection<?> items) {
        List<String> labels = new ArrayList<>();
        for (Object item : items) {
            if (item == null) {
                continue;
            }
            if (item instanceof Map<?, ?> map) {
                Object name = map.get("name");
                Object qty = map.get("quantity");
                if (name != null) {
                    labels.add(qty != null ? name + " x" + qty : name.toString());
                }
            } else {
                String text = item.toString().trim();
                if (!text.isEmpty()) {
                    labels.add(text);
                }
            }
        }
        return labels;
    }
}
