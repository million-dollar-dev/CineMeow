package com.cinemeow.notification_service.event;

import lombok.Builder;

import java.time.LocalDateTime;
import java.util.List;

@Builder
public record BookingConfirmedEvent(
        String eventId,
        String bookingId,
        String recipientEmail,
        String recipientName,
        String movieTitle,
        String cinemaName,
        String roomName,
        String posterPath,
        LocalDateTime startTime,
        List<String> seatLabels,
        Double finalPrice,
        String qrCodeUrl,
        LocalDateTime occurredAt
) {}
