package com.cinemeow.payment_service.exception;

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
    VNPAY_SIGNING_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "VNPay signature generation failed"),
    PAYPAL_PAYMENT_FAILED(HttpStatus.BAD_GATEWAY, "PayPal payment processing failed"),
    VNPAY_PAYMENT_FAILED(HttpStatus.BAD_GATEWAY, "VNPay payment processing failed"),
    PAYMENT_UNKNOWN_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected payment error occurred"),
    BOOKING_NOT_FOUND(HttpStatus.NOT_FOUND, "Booking not found"),
    INVALID_PAYMENT_REQUEST(HttpStatus.BAD_REQUEST, "Invalid payment request"),
    PAYMENT_METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Payment method is not supported"),
    ;

    HttpStatusCode statusCode;
    String message;
}
