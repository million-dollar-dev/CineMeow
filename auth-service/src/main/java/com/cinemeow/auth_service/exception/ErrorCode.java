package com.cinemeow.auth_service.exception;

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
    USER_NOT_EXISTED(HttpStatus.NOT_FOUND, "User not found"),
    ROLE_NOT_EXISTED(HttpStatus.NOT_FOUND, "Role not found"),
    PERMISSION_NOT_EXISTED(HttpStatus.NOT_FOUND, "Permission not found"),
    REFRESH_TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "Refresh token is invalid or expired"),
    TOKEN_NOT_FOUND(HttpStatus.NOT_FOUND, "Token not found"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication is required"),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "You do not have permission to access this resource"),
    DATA_INTEGRITY_VIOLATION(HttpStatus.BAD_REQUEST, "Data integrity violation"),
    INVALID_JWT(HttpStatus.UNAUTHORIZED, "Invalid or expired access token"),
    PARSE_ERROR(HttpStatus.BAD_REQUEST, "Malformed request payload"),
    ACTIVE_CODE_INVALID(HttpStatus.BAD_REQUEST, "Activation link has expired or already been used"),
    ;

    HttpStatusCode statusCode;
    String message;
}
