package com.cinemeow.notification_service.helper;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

class EmailFormatUtilsTest {

    @Test
    void formatVnd_formatsNumericAndStringValues() {
        assertEquals("160.000 ₫", EmailFormatUtils.formatVnd(160000.0));
        assertEquals("295.000 ₫", EmailFormatUtils.formatVnd(new BigDecimal("295000")));
        assertEquals("0 ₫", EmailFormatUtils.formatVnd(null));
        assertEquals("120.000 ₫", EmailFormatUtils.formatVnd("120.000 ₫"));
    }

    @Test
    void formatShowtime_formatsLocalDateTimeAndIsoStringInVietnamese() {
        LocalDateTime sundayShowtime = LocalDateTime.of(2026, 12, 20, 19, 30);
        assertEquals("19:30 — CN, 20/12/2026", EmailFormatUtils.formatShowtime(sundayShowtime));

        LocalDateTime mondayShowtime = LocalDateTime.of(2026, 12, 21, 9, 5);
        assertEquals("09:05 — T2, 21/12/2026", EmailFormatUtils.formatShowtime(mondayShowtime));

        assertEquals("19:30 — CN, 20/12/2026", EmailFormatUtils.formatShowtime("2026-12-20T19:30"));
        assertEquals("Đang cập nhật", EmailFormatUtils.formatShowtime(null));
    }

    @Test
    void fallbackHelpers_handleNullAndBlank() {
        assertEquals("CM-TICKET", EmailFormatUtils.formatShortBookingCode("  "));
        assertEquals("BK-100", EmailFormatUtils.formatShortBookingCode(" BK-100 "));
        assertEquals("Quý khách", EmailFormatUtils.fallbackIfBlank(null, "Quý khách"));
        assertEquals("Minh", EmailFormatUtils.fallbackIfBlank(" Minh ", "Quý khách"));
    }
}
