package com.cinemeow.notification_service.controller;

import com.cinemeow.notification_service.enums.EmailTemplateType;
import com.cinemeow.notification_service.helper.EmailFormatUtils;
import com.cinemeow.notification_service.service.TemplateService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Profile({"local", "dev"})
@RestController
@RequestMapping("/email/preview")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EmailPreviewController {
    TemplateService templateService;

    @GetMapping(value = "/{templateKey}", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public ResponseEntity<String> previewTemplate(@PathVariable String templateKey) {
        return EmailTemplateType.fromKey(templateKey)
                .map(type -> {
                    Map<String, Object> sample = buildSampleData(type);
                    sample.putIfAbsent("subject", type.getDefaultSubject());
                    String html = templateService.buildEmailTemplate(type.getTemplateKey(), sample);
                    return ResponseEntity.ok()
                            .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                            .body(html);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private Map<String, Object> buildSampleData(EmailTemplateType type) {
        Map<String, Object> data = new HashMap<>();
        LocalDateTime sampleTime = LocalDateTime.of(2026, 12, 20, 19, 30);

        switch (type) {
            case CONFIRM_BOOKING -> {
                data.put("bookingCode", "BK-20261220-881");
                data.put("recipientName", "hoangtuan");
                data.put("posterPath", null);
                data.put("movieTitle", "Dune: Hành Tinh Cát - Phần Hai");
                data.put("cinemaName", "CineMeow Landmark 81");
                data.put("roomName", "Phòng 01 (IMAX)");
                data.put("startTime", sampleTime);
                data.put("seats", "H1, H2");
                data.put("seatCount", 2);
                data.put("fnbItems", List.of(Map.of("name", "Combo Couple", "quantity", 1)));
                data.put("totalPrice", 295000.0);
                data.put("qrCodeUrl", "https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=BK-20261220-881");
            }
            case REGISTER_CONFIRMATION -> {
                data.put("recipientName", "hoangtuan");
                data.put("expiresHours", 24);
                data.put("verificationUrl", "https://cinemeow.vn/verify?token=cm-verify-9921a8c2");
            }
            case BOOKING_REFUNDED -> {
                data.put("bookingCode", "BK-20261220-881");
                data.put("refundCode", "RFD-20261220-001");
                data.put("movieTitle", "Dune: Hành Tinh Cát - Phần Hai");
                data.put("refundAmount", 295000.0);
                data.put("gatewayName", "VNPay-QR (1–3 ngày làm việc)");
                data.put("refundReason", "Khách hàng yêu cầu hủy vé trước giờ chiếu");
            }
            case SHOWTIME_REMINDER -> {
                data.put("bookingCode", "BK-20261220-881");
                data.put("movieTitle", "Dune: Hành Tinh Cát - Phần Hai");
                data.put("cinemaName", "CineMeow Landmark 81");
                data.put("roomName", "Phòng IMAX 01");
                data.put("startTimeFormatted", EmailFormatUtils.formatShowtime(sampleTime));
                data.put("seats", "H1, H2");
                data.put("qrCodeUrl", "https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=BK-20261220-881");
            }
            case PASSWORD_RESET -> {
                data.put("recipientName", "hoangtuan");
                data.put("expiresMinutes", 15);
                data.put("otpCode", "482 915");
                data.put("resetUrl", "https://cinemeow.vn/reset-password?token=otp-482915");
            }
        }
        return data;
    }
}
