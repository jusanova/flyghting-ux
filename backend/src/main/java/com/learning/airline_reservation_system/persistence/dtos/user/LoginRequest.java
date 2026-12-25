package com.learning.airline_reservation_system.persistence.dtos.user;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Enter your email address.")
        String email,

        @NotBlank(message = "Enter your password.")
        String password
) {
    public LoginRequest {
        email = email == null ? null : email.strip().toLowerCase();
    }

    @Override
    public String toString() {
        return "LoginRequest[email=" + email + ", password=***]";
    }
}
