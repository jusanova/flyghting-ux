package com.learning.airline_reservation_system.application.validations.password;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.nio.charset.StandardCharsets;

/**
 * Length matters more than forced symbols. BCrypt reads at most 72 bytes,
 * so longer input is rejected instead of being cut silently.
 */
public class ValidPasswordValidator implements ConstraintValidator<ValidPassword, String> {

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return value != null
                && !value.isBlank()
                && value.length() >= 10
                && value.length() <= 64
                && value.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
