package com.cinemeow.booking_service.exception;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.FieldDefaults;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected internal error occurred"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Validation failed"),
    PARSE_ERROR(HttpStatus.BAD_REQUEST, "Malformed request payload"),
    DATA_INTEGRITY_VIOLATION(HttpStatus.BAD_REQUEST, "Data integrity violation"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication is required"),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "You do not have permission to access this resource"),
    BRAND_NOT_EXISTED(HttpStatus.NOT_FOUND, "Brand not found"),
    CINEMA_NOT_EXISTED(HttpStatus.NOT_FOUND, "Cinema not found"),
    ROOM_NOT_EXISTED(HttpStatus.NOT_FOUND, "Room not found"),
    BOOKING_NOT_EXISTED(HttpStatus.NOT_FOUND, "Booking not found"),
    SEAT_NOT_EXISTED(HttpStatus.NOT_FOUND, "Seat not found"),
    TICKET_PRICE_NOT_EXISTED(HttpStatus.NOT_FOUND, "Ticket price configuration not found"),
    ROOM_CAPACITY_EXCEED(HttpStatus.BAD_REQUEST, "Cannot add more seats: capacity exceeded"),
    SHOWTIME_NOT_AVAILABLE(HttpStatus.BAD_REQUEST, "Showtime is not available for booking"),
    INVALID_SEAT(HttpStatus.BAD_REQUEST, "Selected seat is invalid"),
    SEAT_NOT_AVAILABLE(HttpStatus.CONFLICT, "One or more selected seats are already reserved or booked"),
    SEAT_NOT_LOCKED(HttpStatus.CONFLICT, "Seat hold has expired or is not locked"),
    QR_GENERATION_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to generate ticket QR code"),
    QR_INVALID(HttpStatus.BAD_REQUEST, "Invalid QR code"),
    SEAT_SINGLE_GAP_VIOLATED(HttpStatus.BAD_REQUEST, "Cannot leave a single isolated empty seat"),
    SEAT_COUPLE_PAIR_INCOMPLETE(HttpStatus.BAD_REQUEST, "Couple seats must be selected together as a pair"),
    ;

    HttpStatusCode statusCode;
    String message;
}
