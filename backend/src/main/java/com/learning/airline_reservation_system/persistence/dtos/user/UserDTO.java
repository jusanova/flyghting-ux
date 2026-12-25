package com.learning.airline_reservation_system.persistence.dtos.user;

public record UserDTO(
        Long id,
        String email,
        String fullName,
        String role
) {
}
