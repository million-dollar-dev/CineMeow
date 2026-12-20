package com.cinemeow.payment_service.util;

import com.cinemeow.payment_service.exception.AppException;
import com.cinemeow.payment_service.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class GuardUtilsTest {

    @Test
    void checkConditionAndRaise_shouldThrowWhenTrue() {
        AppException ex = assertThrows(AppException.class,
                () -> GuardUtils.checkConditionAndRaise(true, ErrorCode.VNPAY_SIGNING_FAILED));
        assertEquals(ErrorCode.VNPAY_SIGNING_FAILED, ex.getErrorCode());
        assertDoesNotThrow(() -> GuardUtils.checkConditionAndRaise(false, ErrorCode.INVALID_PAYMENT_REQUEST));
    }

    @Test
    void requireNonNull_shouldReturnOrThrow() {
        assertEquals("TXN123", GuardUtils.requireNonNull("TXN123", ErrorCode.INVALID_PAYMENT_REQUEST));
        assertThrows(AppException.class, () -> GuardUtils.requireNonNull(null, ErrorCode.INVALID_PAYMENT_REQUEST));
    }
}
