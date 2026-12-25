package com.learning.airline_reservation_system.persistence.dtos.user;

import java.time.LocalDateTime;

public record ActivityDTO(
        Long id,
        String action,
        String userEmail,
        String details,
        LocalDateTime createdAt
) {
}
