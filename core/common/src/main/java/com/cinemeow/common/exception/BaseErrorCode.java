package com.cinemeow.common.exception;

import org.springframework.http.HttpStatusCode;

public interface BaseErrorCode {
    String name();
    String getMessage();
    HttpStatusCode getStatusCode();
}
