package com.terradecile.exception;

/** Thrown when the email or password is wrong. Mapped to HTTP 401. */
public class BadCredentialsException extends RuntimeException {

    public BadCredentialsException(String message) {
        super(message);
    }
}
