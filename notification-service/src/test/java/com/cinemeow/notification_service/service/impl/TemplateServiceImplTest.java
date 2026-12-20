package com.cinemeow.notification_service.service.impl;

import com.cinemeow.notification_service.config.EmailBrandProperties;
import com.cinemeow.notification_service.enums.EmailTemplateType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templatemode.TemplateMode;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TemplateServiceImplTest {

    private TemplateServiceImpl templateService;

    @BeforeEach
    void setUp() {
        ClassLoaderTemplateResolver resolver = new ClassLoaderTemplateResolver();
        resolver.setPrefix("templates/");
        resolver.setSuffix(".html");
        resolver.setTemplateMode(TemplateMode.HTML);
        resolver.setCharacterEncoding("UTF-8");

        SpringTemplateEngine engine = new SpringTemplateEngine();
        engine.setTemplateResolver(resolver);

        templateService = new TemplateServiceImpl(engine, new EmailBrandProperties());
    }

    @Test
    void confirmBooking_rendersFullTicketCardAndMinimalFallbackWithoutPosterOrFnb() {
        Map<String, Object> fullData = new HashMap<>();
        fullData.put("bookingCode", "BK-20261220-881");
        fullData.put("movieTitle", "Dune: Hành Tinh Cát - Phần Hai");
        fullData.put("cinemaName", "CineMeow Landmark 81");
        fullData.put("roomName", "Phòng 01 (IMAX)");
        fullData.put("startTime", LocalDateTime.of(2026, 12, 20, 19, 30));
        fullData.put("seats", "H1, H2");
        fullData.put("fnbItems", List.of(Map.of("name", "Combo Couple", "quantity", 1)));
        fullData.put("totalPrice", 295000.0);
        fullData.put("qrCodeUrl", "https://cinemeow.vn/qr/BK-20261220-881.png");

        String fullHtml = templateService.buildEmailTemplate(EmailTemplateType.CONFIRM_BOOKING.getTemplateKey(), fullData);
        assertTrue(fullHtml.contains("CineMeow Ticket"));
        assertTrue(fullHtml.contains("#BK-20261220-881"));
        assertTrue(fullHtml.contains("19:30 — CN, 20/12/2026"));
        assertTrue(fullHtml.contains("295.000 ₫"));
        assertTrue(fullHtml.contains("Combo Couple x1"));
        assertTrue(fullHtml.contains("✓ Đã Thanh Toán") || fullHtml.contains("&#10003; Đã Thanh Toán"));
        assertTrue(fullHtml.contains("1900 6868"));

        Map<String, Object> minimalData = new HashMap<>();
        minimalData.put("movieTitle", "Interstellar");
        minimalData.put("cinemaName", "CineMeow Q1");
        minimalData.put("roomName", "Rạp 02");
        minimalData.put("seats", "A1");
        minimalData.put("totalPrice", 95000.0);

        String minimalHtml = templateService.buildEmailTemplate("confirm-booking", minimalData);
        assertTrue(minimalHtml.contains("95.000 ₫"));
        assertTrue(minimalHtml.contains("MÃ QR VÉ"));
        assertFalse(minimalHtml.contains("Bắp &amp; Nước kèm theo"));
    }

    @Test
    void registerConfirmation_rendersVerificationLinkAndBrandFooter() {
        Map<String, Object> data = Map.of(
                "recipientName", "hoangtuan",
                "verificationUrl", "https://cinemeow.vn/verify?token=abc-123"
        );

        String html = templateService.buildEmailTemplate("register-confirmation", data);
        assertTrue(html.contains("Xác nhận tài khoản"));
        assertTrue(html.contains("hoangtuan"));
        assertTrue(html.contains("https://cinemeow.vn/verify?token=abc-123"));
        assertTrue(html.contains("24 giờ"));
    }

    @Test
    void bookingRefunded_rendersFormattedAmountAndRefundDetails() {
        Map<String, Object> data = Map.of(
                "bookingCode", "BK-20261220-881",
                "refundCode", "RFD-20261220-001",
                "movieTitle", "Dune 2",
                "refundAmount", 160000.0,
                "gatewayName", "VNPay-QR"
        );

        String html = templateService.buildEmailTemplate("booking-refunded", data);
        assertTrue(html.contains("Hoàn tiền đã được ghi nhận"));
        assertTrue(html.contains("RFD-20261220-001"));
        assertTrue(html.contains("160.000 ₫"));
    }

    @Test
    void showtimeReminder_rendersShowtimeAndOptionalQr() {
        Map<String, Object> data = Map.of(
                "bookingCode", "BK-777",
                "movieTitle", "Dune 2",
                "cinemaName", "CineMeow Landmark 81",
                "roomName", "IMAX 01",
                "startTime", LocalDateTime.of(2026, 12, 20, 19, 30),
                "seats", "F5, F6",
                "qrCodeUrl", "https://cinemeow.vn/qr/BK-777.png"
        );

        String html = templateService.buildEmailTemplate("showtime-reminder", data);
        assertTrue(html.contains("Suất chiếu sắp bắt đầu (còn 60 phút)"));
        assertTrue(html.contains("19:30 — CN, 20/12/2026"));
        assertTrue(html.contains("F5, F6"));
    }

    @Test
    void passwordReset_rendersOtpCodeWithAndWithoutResetUrl() {
        String withUrl = templateService.buildEmailTemplate("password-reset", Map.of(
                "recipientName", "hoangtuan",
                "otpCode", "482 915",
                "resetUrl", "https://cinemeow.vn/reset?token=xyz"
        ));
        assertTrue(withUrl.contains("482 915"));
        assertTrue(withUrl.contains("Đặt lại mật khẩu"));
        assertTrue(withUrl.contains("https://cinemeow.vn/reset?token=xyz"));

        String otpOnly = templateService.buildEmailTemplate("password-reset", Map.of(
                "otpCode", "111 222"
        ));
        assertTrue(otpOnly.contains("111 222"));
    }

    @Test
    void resolveSubject_prefersExplicitSubjectAndFallsBackToEnumDefault() {
        assertEquals("Custom Subject", templateService.resolveSubject("confirm-booking", "Custom Subject"));
        assertEquals(EmailTemplateType.CONFIRM_BOOKING.getDefaultSubject(),
                templateService.resolveSubject("confirm-booking", "  "));
    }
}
