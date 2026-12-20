package com.cinemeow.auth_service.util;

import com.cinemeow.auth_service.exception.AppException;
import com.cinemeow.auth_service.exception.ErrorCode;

/**
 * Guard and precondition utilities local to auth-service.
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
