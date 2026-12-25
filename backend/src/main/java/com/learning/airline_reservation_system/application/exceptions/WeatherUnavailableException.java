package com.learning.airline_reservation_system.application.exceptions;

public class WeatherUnavailableException extends RuntimeException {
    public WeatherUnavailableException() {
        super("Weather is not available right now.");
    }
}
