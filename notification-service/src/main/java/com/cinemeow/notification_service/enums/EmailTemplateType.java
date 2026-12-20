package com.cinemeow.notification_service.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;
import java.util.Optional;

@Getter
@RequiredArgsConstructor
public enum EmailTemplateType {
    CONFIRM_BOOKING(
            "confirm-booking",
            "confirm-booking",
            "Vé điện tử CineMeow - Đặt vé thành công"
    ),
    REGISTER_CONFIRMATION(
            "register-confirmation",
            "register-confirmation",
            "Xác nhận tài khoản - CineMeow"
    ),
    BOOKING_REFUNDED(
            "booking-refunded",
            "booking-refunded",
            "Hoàn tiền đã được ghi nhận - CineMeow"
    ),
    SHOWTIME_REMINDER(
            "showtime-reminder",
            "showtime-reminder",
            "Nhắc lịch chiếu phim sắp bắt đầu - CineMeow"
    ),
    PASSWORD_RESET(
            "password-reset",
            "password-reset",
            "Mã OTP đặt lại mật khẩu - CineMeow"
    );

    private final String templateKey;
    private final String templatePath;
    private final String defaultSubject;

    public static Optional<EmailTemplateType> fromKey(String key) {
        if (key == null || key.isBlank()) {
            return Optional.empty();
        }
        String normalized = key.trim();
        return Arrays.stream(values())
                .filter(type -> type.templateKey.equalsIgnoreCase(normalized)
                        || type.templatePath.equalsIgnoreCase(normalized))
                .findFirst();
    }
}
