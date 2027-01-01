package com.cinemeow.common.exception;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.FieldDefaults;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public enum ErrorCode implements BaseErrorCode {
    // --- System & Common Errors ---
    UNCATEGORIZED_EXCEPTION(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected internal error occurred"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication is required"),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "You do not have permission to access this resource"),
    INVALID_KEY(HttpStatus.BAD_REQUEST, "Invalid message key"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Validation failed"),
    DATA_INTEGRITY_VIOLATION(HttpStatus.BAD_REQUEST, "Data integrity violation"),
    INVALID_JWT(HttpStatus.UNAUTHORIZED, "Invalid or expired access token"),
    PARSE_ERROR(HttpStatus.BAD_REQUEST, "Malformed request payload"),
    RATE_LIMIT_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Please try again later"),

    // --- Movie Service ---
    MOVIE_NOT_FOUND(HttpStatus.NOT_FOUND, "Movie not found"),
    GENRE_NOT_FOUND(HttpStatus.NOT_FOUND, "Genre not found"),

    // --- Cinema & FnB Service ---
    BRAND_NOT_EXISTED(HttpStatus.NOT_FOUND, "Brand not found"),
    CINEMA_NOT_EXISTED(HttpStatus.NOT_FOUND, "Cinema not found"),
    ROOM_NOT_EXISTED(HttpStatus.NOT_FOUND, "Room not found"),
    SEAT_NOT_EXISTED(HttpStatus.NOT_FOUND, "Seat not found"),
    SEAT_NOT_AVAILABLE(HttpStatus.CONFLICT, "Seat is already reserved or booked"),
    SEAT_NOT_LOCKED(HttpStatus.CONFLICT, "Seat hold has expired or is not locked"),
    FNB_ITEM_NOT_EXISTED(HttpStatus.NOT_FOUND, "F&B item not found"),
    ROOM_CAPACITY_EXCEED(HttpStatus.BAD_REQUEST, "Cannot add more seats: room capacity exceeded"),
    SEAT_UPDATE_FAILED(HttpStatus.BAD_REQUEST, "Failed to update seat status"),

    // --- Showtime Service ---
    SHOWTIME_NOT_EXISTED(HttpStatus.NOT_FOUND, "Showtime not found"),
    SEAT_SINGLE_GAP_VIOLATED(HttpStatus.BAD_REQUEST, "Cannot leave a single isolated empty seat"),
    SHOWTIME_OVERLAPPED(HttpStatus.CONFLICT, "Showtime overlaps with an existing screening or insufficient buffer time"),

    // --- Profile Service ---
    PROFILE_NOT_FOUND(HttpStatus.NOT_FOUND, "Profile not found"),

    // --- Promotion Service ---
    PROMOTION_NOT_EXISTED(HttpStatus.NOT_FOUND, "Promotion not found"),

    // --- Review Service ---
    REVIEW_NOT_EXISTED(HttpStatus.NOT_FOUND, "Review not found"),
    REVIEW_ALREADY_EXISTS(HttpStatus.CONFLICT, "You have already reviewed this movie"),
    REVIEW_UNAUTHORIZED(HttpStatus.FORBIDDEN, "You are not allowed to modify or delete this review"),
    REVIEW_INVALID_STATUS(HttpStatus.BAD_REQUEST, "Invalid moderation status")
    ;

    HttpStatusCode statusCode;
    String message;
}
