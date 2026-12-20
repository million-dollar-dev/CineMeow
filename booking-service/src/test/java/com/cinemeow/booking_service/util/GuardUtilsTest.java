package com.cinemeow.booking_service.util;

import com.cinemeow.booking_service.exception.AppException;
import com.cinemeow.booking_service.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class GuardUtilsTest {

    @Test
    void checkConditionAndRaise_shouldThrowWithLazyMessage_whenTrue() {
        AppException ex = assertThrows(AppException.class,
                () -> GuardUtils.checkConditionAndRaise(true, ErrorCode.INVALID_SEAT, () -> "Seat already taken"));
        assertEquals(ErrorCode.INVALID_SEAT, ex.getErrorCode());
        assertEquals("Seat already taken", ex.getMessage());
    }

    @Test
    void checkConditionAndRaise_shouldNotEvaluateSupplier_whenFalse() {
        AtomicBoolean called = new AtomicBoolean(false);
        assertDoesNotThrow(() -> GuardUtils.checkConditionAndRaise(
                false,
                ErrorCode.INVALID_SEAT,
                () -> {
                    called.set(true);
                    return "Should not evaluate";
                }
        ));
        assertFalse(called.get());
    }

    @Test
    void requireNotBlankAndNonNull_shouldValidateProperly() {
        assertEquals("abc", GuardUtils.requireNotBlank(" abc ", ErrorCode.UNAUTHENTICATED));
        assertThrows(AppException.class, () -> GuardUtils.requireNotBlank(" ", ErrorCode.UNAUTHENTICATED));
        assertThrows(AppException.class, () -> GuardUtils.requireNonNull(null, ErrorCode.ROOM_NOT_EXISTED));
    }
}
