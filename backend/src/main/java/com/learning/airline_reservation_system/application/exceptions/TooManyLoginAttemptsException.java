package com.learning.airline_reservation_system.application.exceptions;

public class TooManyLoginAttemptsException extends RuntimeException {
    public TooManyLoginAttemptsException() {
        super("Too many failed attempts. Try again in 15 minutes.");
    }
}
