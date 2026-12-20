package com.cinemeow.common.util;

import com.cinemeow.common.exception.AppException;
import com.cinemeow.common.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class GuardUtilsTest {

    @Test
    void checkConditionAndRaise_shouldThrow_whenConditionIsTrue() {
        AppException ex = assertThrows(AppException.class,
                () -> GuardUtils.checkConditionAndRaise(true, ErrorCode.REVIEW_ALREADY_EXISTS));
        assertEquals(ErrorCode.REVIEW_ALREADY_EXISTS, ex.getErrorCode());
    }

    @Test
    void checkConditionAndRaise_shouldNotThrowOrEvaluateSupplier_whenConditionIsFalse() {
        AtomicBoolean evaluated = new AtomicBoolean(false);
        assertDoesNotThrow(() -> GuardUtils.checkConditionAndRaise(
                false,
                ErrorCode.REVIEW_UNAUTHORIZED,
                () -> {
                    evaluated.set(true);
                    return "Should not run";
                }
        ));
        assertFalse(evaluated.get());
    }

    @Test
    void checkConditionAndRaise_shouldUseCustomMessage_whenConditionIsTrue() {
        AppException ex = assertThrows(AppException.class,
                () -> GuardUtils.checkConditionAndRaise(true, ErrorCode.VALIDATION_ERROR, () -> "Custom detail"));
        assertEquals("Custom detail", ex.getMessage());
        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
    }

    @Test
    void requireNotBlank_shouldReturnTrimmedOrThrow() {
        assertEquals("user-1", GuardUtils.requireNotBlank("  user-1  ", ErrorCode.UNAUTHENTICATED));
        assertThrows(AppException.class, () -> GuardUtils.requireNotBlank("   ", ErrorCode.UNAUTHENTICATED));
        assertThrows(AppException.class, () -> GuardUtils.requireNotBlank(null, ErrorCode.UNAUTHENTICATED));
    }

    @Test
    void requireNonNull_shouldReturnObjectOrThrow() {
        assertEquals("ok", GuardUtils.requireNonNull("ok", ErrorCode.INVALID_KEY));
        assertThrows(AppException.class, () -> GuardUtils.requireNonNull(null, ErrorCode.INVALID_KEY));
    }
}
