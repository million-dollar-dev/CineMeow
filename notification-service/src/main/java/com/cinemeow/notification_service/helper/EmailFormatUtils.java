package com.cinemeow.notification_service.helper;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;

/**
 * Utility helpers for formatting currency, showtime dates, and email template fallbacks
 * in Vietnamese locale without introducing dependencies on web/request context.
 */
public final class EmailFormatUtils {

    private static final Locale VI_LOCALE = Locale.forLanguageTag("vi-VN");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm", VI_LOCALE);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy", VI_LOCALE);

    private EmailFormatUtils() {
    }

    public static String formatVnd(Object amount) {
        if (amount == null) {
            return "0 ₫";
        }

        BigDecimal value;
        if (amount instanceof BigDecimal bd) {
            value = bd;
        } else if (amount instanceof Number num) {
            value = BigDecimal.valueOf(num.doubleValue());
        } else if (amount instanceof String str) {
            String trimmed = str.trim();
            if (trimmed.isEmpty()) {
                return "0 ₫";
            }
            if (trimmed.endsWith("₫") || trimmed.endsWith("đ")) {
                return trimmed;
            }
            try {
                value = new BigDecimal(trimmed.replace(",", ""));
            } catch (NumberFormatException ex) {
                return trimmed;
            }
        } else {
            return amount.toString();
        }

        DecimalFormatSymbols symbols = new DecimalFormatSymbols(VI_LOCALE);
        symbols.setGroupingSeparator('.');
        symbols.setDecimalSeparator(',');
        DecimalFormat formatter = new DecimalFormat("#,##0", symbols);
        return formatter.format(value) + " ₫";
    }

    public static String formatShowtime(Object startTime) {
        if (startTime == null) {
            return "Đang cập nhật";
        }

        LocalDateTime dateTime = null;
        if (startTime instanceof LocalDateTime ldt) {
            dateTime = ldt;
        } else if (startTime instanceof String str) {
            String trimmed = str.trim();
            if (trimmed.isEmpty()) {
                return "Đang cập nhật";
            }
            try {
                dateTime = LocalDateTime.parse(trimmed);
            } catch (DateTimeParseException ex) {
                return trimmed;
            }
        } else {
            return startTime.toString();
        }

        return String.format("%s — %s, %s",
                TIME_FMT.format(dateTime),
                shortVietnameseDay(dateTime.getDayOfWeek()),
                DATE_FMT.format(dateTime));
    }

    public static String formatShortBookingCode(String bookingId) {
        if (bookingId == null || bookingId.isBlank()) {
            return "CM-TICKET";
        }
        return bookingId.trim();
    }

    public static String fallbackIfBlank(Object value, String fallback) {
        if (value == null) {
            return fallback;
        }
        String text = value.toString().trim();
        return text.isEmpty() ? fallback : text;
    }

    private static String shortVietnameseDay(DayOfWeek dayOfWeek) {
        return switch (dayOfWeek) {
            case MONDAY -> "T2";
            case TUESDAY -> "T3";
            case WEDNESDAY -> "T4";
            case THURSDAY -> "T5";
            case FRIDAY -> "T6";
            case SATURDAY -> "T7";
            case SUNDAY -> "CN";
        };
    }
}
