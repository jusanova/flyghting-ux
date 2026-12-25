package com.learning.airline_reservation_system.persistence.dtos.weather;

/** Current weather at the destination. {@code condition} is the OpenWeather group, e.g. "Clouds". */
public record WeatherDTO(
        String city,
        String countryCode,
        int temperature,
        int feelsLike,
        int windSpeed,
        String condition,
        String description
) {
}
