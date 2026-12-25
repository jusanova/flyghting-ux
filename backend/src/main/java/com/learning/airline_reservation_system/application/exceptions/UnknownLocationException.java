package com.learning.airline_reservation_system.application.exceptions;

public class UnknownLocationException extends RuntimeException {
    public UnknownLocationException(String location) {
        super("We do not know the place \"" + location + "\".");
    }
}
