package com.cinemeow.common.util;

import com.cinemeow.common.exception.AppException;
import com.cinemeow.common.exception.BaseErrorCode;

import java.util.function.Supplier;

/**
 * Shared guard and precondition utilities for throwing standardized {@link AppException}s.
 */
public final class GuardUtils {

    private GuardUtils() {
    }

    /**
     * Raises {@link AppException} when {@code shouldRaise} evaluates to {@code true}.
     */
    public static void checkConditionAndRaise(boolean shouldRaise, BaseErrorCode errorCode) {
        if (shouldRaise) {
            throw new AppException(errorCode);
        }
    }

    /**
     * Raises {@link AppException} with a lazily evaluated message when {@code shouldRaise} is {@code true}.
     */
    public static void checkConditionAndRaise(
            boolean shouldRaise,
            BaseErrorCode errorCode,
            Supplier<String> messageSupplier
    ) {
        if (shouldRaise) {
            String message = messageSupplier != null ? messageSupplier.get() : errorCode.getMessage();
            throw new AppException(errorCode, message);
        }
    }

    /**
     * Ensures the given string is non-null and non-blank, returning its trimmed value.
     */
    public static String requireNotBlank(String value, BaseErrorCode errorCode) {
        if (value == null || value.isBlank()) {
            throw new AppException(errorCode);
        }
        return value.trim();
    }

    /**
     * Ensures the given value is non-null and returns it.
     */
    public static <T> T requireNonNull(T value, BaseErrorCode errorCode) {
        if (value == null) {
            throw new AppException(errorCode);
        }
        return value;
    }
}
