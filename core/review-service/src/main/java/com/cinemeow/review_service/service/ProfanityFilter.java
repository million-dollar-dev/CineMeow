package com.cinemeow.review_service.service;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Basic keyword-based profanity and spam detector for Phase 1 review moderation.
 */
@Component
public class ProfanityFilter {

    private static final Set<String> BLOCKED_KEYWORDS = Set.of(
            "dm", "vcl", "clmm", "cmm", "lừa đảo", "lua dao", "scam",
            "web sex", "cá độ", "ca do", "nhà cái", "nha cai", "fuck", "shit"
    );

    public List<String> findFlaggedKeywords(String... fields) {
        if (fields == null || fields.length == 0) {
            return List.of();
        }
        StringBuilder combined = new StringBuilder();
        for (String field : fields) {
            if (field != null) {
                combined.append(' ').append(field.toLowerCase(Locale.ROOT));
            }
        }
        String normalized = combined.toString();
        return BLOCKED_KEYWORDS.stream()
                .filter(kw -> containsWholeTokenOrPhrase(normalized, kw))
                .sorted()
                .toList();
    }

    private boolean containsWholeTokenOrPhrase(String text, String keyword) {
        int index = text.indexOf(keyword);
        while (index >= 0) {
            boolean startOk = index == 0 || !Character.isLetterOrDigit(text.charAt(index - 1));
            int end = index + keyword.length();
            boolean endOk = end == text.length() || !Character.isLetterOrDigit(text.charAt(end));
            if (startOk && endOk) {
                return true;
            }
            index = text.indexOf(keyword, index + 1);
        }
        return false;
    }
}
