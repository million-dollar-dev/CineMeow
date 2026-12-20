package com.cinemeow.notification_service.consumer;

import com.cinemeow.notification_service.dto.request.SendMailRequest;
import com.cinemeow.notification_service.entity.Recipient;
import com.cinemeow.notification_service.enums.EmailTemplateType;
import com.cinemeow.notification_service.event.BookingConfirmedEvent;
import com.cinemeow.notification_service.helper.EmailFormatUtils;
import com.cinemeow.notification_service.service.EmailService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EmailConsumer {
    EmailService emailService;

    @KafkaListener(topics = "booking.confirmed", groupId = "email-notification-group")
    public void consumeBookingConfirmed(BookingConfirmedEvent event) {
        log.info("[Kafka] Received BookingConfirmedEvent: eventId={}, bookingId={}", event.eventId(), event.bookingId());

        if (event.recipientEmail() == null || event.recipientEmail().isBlank()) {
            log.warn("[Kafka] Skip sending email because recipientEmail is empty for bookingId={}", event.bookingId());
            return;
        }

        Recipient recipient = Recipient.builder()
                .email(event.recipientEmail())
                .name(event.recipientName())
                .build();

        String bookingCode = EmailFormatUtils.formatShortBookingCode(event.bookingId());
        List<String> seatList = event.seatLabels() != null ? event.seatLabels() : List.of();
        String seatsText = String.join(", ", seatList);

        Map<String, Object> data = new HashMap<>();
        data.put("bookingCode", bookingCode);
        data.put("recipientName", EmailFormatUtils.fallbackIfBlank(event.recipientName(), "Quý khách"));
        data.put("posterPath", event.posterPath());
        data.put("movieTitle", event.movieTitle());
        data.put("cinemaName", event.cinemaName());
        data.put("roomName", event.roomName());
        data.put("startTime", event.startTime());
        data.put("startTimeFormatted", EmailFormatUtils.formatShowtime(event.startTime()));
        data.put("seats", seatsText);
        data.put("seatCount", seatList.size());
        data.put("totalPrice", event.finalPrice());
        data.put("totalPriceFormatted", EmailFormatUtils.formatVnd(event.finalPrice()));
        data.put("qrCodeUrl", event.qrCodeUrl());

        SendMailRequest mailRequest = SendMailRequest.builder()
                .to(recipient)
                .data(data)
                .subject("Vé điện tử #" + bookingCode + " - CineMeow")
                .templateName(EmailTemplateType.CONFIRM_BOOKING.getTemplateKey())
                .build();

        emailService.sendMail(mailRequest);
    }
}
