package com.cinemeow.notification_service.consumer;

import com.cinemeow.notification_service.dto.request.SendMailRequest;
import com.cinemeow.notification_service.enums.EmailTemplateType;
import com.cinemeow.notification_service.event.BookingConfirmedEvent;
import com.cinemeow.notification_service.service.EmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class EmailConsumerTest {

    @Mock
    private EmailService emailService;

    @InjectMocks
    private EmailConsumer emailConsumer;

    @Test
    void consumeBookingConfirmed_mapsFormattedFieldsAndEnumTemplateKey() {
        BookingConfirmedEvent event = BookingConfirmedEvent.builder()
                .eventId("evt-1")
                .bookingId("BK-20261220-881")
                .recipientEmail("user@cinemeow.vn")
                .recipientName("Hoang Tuan")
                .movieTitle("Dune 2")
                .cinemaName("CineMeow Landmark 81")
                .roomName("IMAX 01")
                .startTime(LocalDateTime.of(2026, 12, 20, 19, 30))
                .seatLabels(List.of("H1", "H2"))
                .finalPrice(295000.0)
                .qrCodeUrl("https://cinemeow.vn/qr/881.png")
                .build();

        emailConsumer.consumeBookingConfirmed(event);

        ArgumentCaptor<SendMailRequest> captor = ArgumentCaptor.forClass(SendMailRequest.class);
        verify(emailService).sendMail(captor.capture());

        SendMailRequest sent = captor.getValue();
        assertEquals(EmailTemplateType.CONFIRM_BOOKING.getTemplateKey(), sent.getTemplateName());
        assertEquals("Vé điện tử #BK-20261220-881 - CineMeow", sent.getSubject());
        assertEquals("BK-20261220-881", sent.getData().get("bookingCode"));
        assertEquals("19:30 — CN, 20/12/2026", sent.getData().get("startTimeFormatted"));
        assertEquals("295.000 ₫", sent.getData().get("totalPriceFormatted"));
        assertEquals("H1, H2", sent.getData().get("seats"));
        assertEquals(2, sent.getData().get("seatCount"));
    }

    @Test
    void consumeBookingConfirmed_skipsWhenRecipientEmailBlank() {
        BookingConfirmedEvent event = BookingConfirmedEvent.builder()
                .eventId("evt-2")
                .bookingId("BK-2")
                .recipientEmail(" ")
                .build();

        emailConsumer.consumeBookingConfirmed(event);

        verifyNoInteractions(emailService);
    }
}
