package com.cinemeow.notification_service.exception;

import com.cinemeow.notification_service.dto.response.BaseResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.HashMap;
import java.util.Map;

@ControllerAdvice
@Slf4j
public class GlobalExceptionHandler {
    @ExceptionHandler(value = Exception.class)
    public ResponseEntity<BaseResponse<?>> handleUncaughtException(Exception exception) {
        log.error("Unhandled exception caught: ", exception);
        ErrorCode errorCode = ErrorCode.UNCATEGORIZED_EXCEPTION;
        return buildErrorResponse(errorCode, errorCode.getMessage(), null);
    }

    @ExceptionHandler(value = AppException.class)
    public ResponseEntity<BaseResponse<?>> handlingAppException(AppException exception) {
        ErrorCode errorCode = exception.getErrorCode();
        String message = exception.getMessage() != null && !exception.getMessage().isBlank()
                ? exception.getMessage()
                : errorCode.getMessage();
        return buildErrorResponse(errorCode, message, null);
    }

    @ExceptionHandler(value = MethodArgumentNotValidException.class)
    public ResponseEntity<BaseResponse<?>> handlingValidation(MethodArgumentNotValidException exception) {
        Map<String, String> errors = new HashMap<>();
        exception.getBindingResult().getFieldErrors()
                .forEach(error -> errors.put(error.getField(), error.getDefaultMessage()));
        ErrorCode errorCode = ErrorCode.VALIDATION_ERROR;
        return buildErrorResponse(errorCode, errorCode.getMessage(), errors);
    }

    @ExceptionHandler(value = {HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<BaseResponse<?>> handlingParseError(Exception exception) {
        ErrorCode errorCode = ErrorCode.PARSE_ERROR;
        return buildErrorResponse(errorCode, errorCode.getMessage(), null);
    }

    private ResponseEntity<BaseResponse<?>> buildErrorResponse(ErrorCode errorCode, String message, Object data) {
        BaseResponse<Object> baseResponse = BaseResponse.builder()
                .status("Error")
                .code(errorCode.getStatusCode().value())
                .error(errorCode.name())
                .message(message)
                .data(data)
                .build();
        return ResponseEntity.status(errorCode.getStatusCode()).body(baseResponse);
    }
}
