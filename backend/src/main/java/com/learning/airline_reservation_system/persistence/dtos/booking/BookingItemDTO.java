package com.learning.airline_reservation_system.persistence.dtos.booking;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingItemDTO(
        Long id,
        UUID bookingId,
        Long flightId,
        String flightNumber,
        String firstname,
        String lastname,
        String ticketNumber,
        BigDecimal price,
        String currency,
        String originCode,
        String originCity,
        String destinationCode,
        String destinationCity,
        LocalDateTime departureTime,
        LocalDateTime arrivalTime
) {
}