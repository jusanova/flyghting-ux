package com.learning.airline_reservation_system.application.validations;

import com.learning.airline_reservation_system.application.validations.password.ValidPasswordValidator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class PasswordValidationTest {

    private final ValidPasswordValidator validator = new ValidPasswordValidator();

    @ParameterizedTest
    @ValueSource(strings = {"ten chars!", "correct horse battery staple", "parole ar garumzīmēm"})
    void accepts(String password) {
        assertTrue(validator.isValid(password, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "short", "          ", "ēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēēē"})
    void rejects(String password) {
        assertFalse(validator.isValid(password, null));
    }
}
