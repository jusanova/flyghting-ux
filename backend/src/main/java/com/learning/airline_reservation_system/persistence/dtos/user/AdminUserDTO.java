package com.learning.airline_reservation_system.persistence.dtos.user;

import java.time.LocalDateTime;

/** What an administrator may see about a user: no password and no password hash. */
public record AdminUserDTO(
        Long id,
        String email,
        String fullName,
        String role,
        LocalDateTime registeredAt,
        long bookings
) {
}
