package com.learning.airline_reservation_system.persistence.dtos.user;

import com.learning.airline_reservation_system.application.validations.name.ValidName;
import com.learning.airline_reservation_system.application.validations.password.ValidPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @ValidName(message = "Enter your name using letters, spaces, hyphens or apostrophes.")
        @Size(max = 100, message = "The name is too long.")
        String fullName,

        @NotBlank(message = "Enter your email address.")
        @Email(regexp = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Enter an email address like name@example.com.")
        @Size(max = 254, message = "The email address is too long.")
        String email,

        @ValidPassword(message = "Use 10 to 64 characters.")
        String password
) {
    public RegisterRequest {
        fullName = fullName == null ? null : fullName.strip();
        email = email == null ? null : email.strip().toLowerCase();
    }

    @Override
    public String toString() {
        return "RegisterRequest[fullName=" + fullName + ", email=" + email + ", password=***]";
    }
}
