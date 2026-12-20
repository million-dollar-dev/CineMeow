package com.cinemeow.booking_service.util;

import com.cinemeow.booking_service.exception.AppException;
import com.cinemeow.booking_service.exception.ErrorCode;

import java.util.function.Supplier;

/**
 * Guard and precondition utilities local to booking-service.
 */
public final class GuardUtils {

    private GuardUtils() {
    }

    /**
     * Raises {@link AppException} when {@code shouldRaise} evaluates to {@code true}.
     */
    public static void checkConditionAndRaise(boolean shouldRaise, ErrorCode errorCode) {
        if (shouldRaise) {
            throw new AppException(errorCode);
        }
    }

    /**
     * Raises {@link AppException} with a lazily evaluated message when {@code shouldRaise} is {@code true}.
     */
    public static void checkConditionAndRaise(
            boolean shouldRaise,
            ErrorCode errorCode,
            Supplier<String> messageSupplier
    ) {
        if (shouldRaise) {
            String message = messageSupplier != null ? messageSupplier.get() : errorCode.getMessage();
            throw new AppException(errorCode, message);
        }
    }

    public static String requireNotBlank(String value, ErrorCode errorCode) {
        if (value == null || value.isBlank()) {
            throw new AppException(errorCode);
        }
        return value.trim();
    }

    public static <T> T requireNonNull(T value, ErrorCode errorCode) {
        if (value == null) {
            throw new AppException(errorCode);
        }
        return value;
    }
}
