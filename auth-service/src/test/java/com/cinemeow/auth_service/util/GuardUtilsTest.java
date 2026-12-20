package com.cinemeow.auth_service.util;

import com.cinemeow.auth_service.exception.AppException;
import com.cinemeow.auth_service.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class GuardUtilsTest {

    @Test
    void checkConditionAndRaise_shouldThrowWhenTrue() {
        AppException ex = assertThrows(AppException.class,
                () -> GuardUtils.checkConditionAndRaise(true, ErrorCode.UNAUTHENTICATED));
        assertEquals(ErrorCode.UNAUTHENTICATED, ex.getErrorCode());
        assertDoesNotThrow(() -> GuardUtils.checkConditionAndRaise(false, ErrorCode.INVALID_JWT));
    }

    @Test
    void requireNotBlankAndNonNull_shouldValidateProperly() {
        assertEquals("token", GuardUtils.requireNotBlank(" token ", ErrorCode.INVALID_JWT));
        assertThrows(AppException.class, () -> GuardUtils.requireNotBlank(" ", ErrorCode.INVALID_JWT));
        assertThrows(AppException.class, () -> GuardUtils.requireNonNull(null, ErrorCode.USER_NOT_EXISTED));
    }
}
