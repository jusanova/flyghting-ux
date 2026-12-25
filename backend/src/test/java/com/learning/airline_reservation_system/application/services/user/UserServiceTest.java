package com.learning.airline_reservation_system.application.services.user;

import com.learning.airline_reservation_system.application.exceptions.*;
import com.learning.airline_reservation_system.application.security.LoginAttemptService;
import com.learning.airline_reservation_system.application.services.activity.ActivityService;
import com.learning.airline_reservation_system.persistence.dtos.user.*;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityType;
import com.learning.airline_reservation_system.persistence.entities.user.*;
import com.learning.airline_reservation_system.persistence.repositories.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserServiceTest {

    private static final String PASSWORD = "correct horse battery";

    private final AppUserRepository users = mock(AppUserRepository.class);
    private final BookingRepository bookings = mock(BookingRepository.class);
    private final ActivityService activity = mock(ActivityService.class);
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private UserService service;

    @BeforeEach
    void setup() {
        service = new UserService(users, bookings, encoder, new LoginAttemptService(), activity);
        when(users.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private AppUser existingUser() {
        AppUser user = new AppUser();
        user.setId(1L);
        user.setEmail("anna@example.com");
        user.setPasswordHash(encoder.encode(PASSWORD));
        when(users.findByEmail("anna@example.com")).thenReturn(Optional.of(user));
        return user;
    }

    @Test
    void register_storesHashInsteadOfPassword() {
        AppUser user = service.register(new RegisterRequest("Anna Ozola", " Anna@Example.com ", PASSWORD));

        assertEquals("anna@example.com", user.getEmail());
        assertEquals(Role.USER, user.getRole());
        assertFalse(user.getPasswordHash().contains(PASSWORD));
        assertTrue(user.getPasswordHash().startsWith("$2"));
        assertTrue(encoder.matches(PASSWORD, user.getPasswordHash()));
    }

    @Test
    void register_duplicateEmail_isRejected() {
        when(users.existsByEmail("anna@example.com")).thenReturn(true);
        assertThrows(ResourceAlreadyExists.class,
                () -> service.register(new RegisterRequest("Anna Ozola", "anna@example.com", PASSWORD)));
        verify(users, never()).save(any());
    }

    @Test
    void login_success_isLogged() {
        AppUser user = existingUser();
        assertSame(user, service.login(new LoginRequest("anna@example.com", PASSWORD), "ip"));
        verify(activity).log(ActivityType.LOGIN, user, null);
    }

    @Test
    void login_wrongPasswordAndUnknownEmail_giveTheSameMessage() {
        existingUser();
        var wrong = assertThrows(InvalidCredentialsException.class,
                () -> service.login(new LoginRequest("anna@example.com", "wrong password"), "ip"));
        var unknown = assertThrows(InvalidCredentialsException.class,
                () -> service.login(new LoginRequest("nobody@example.com", "wrong password"), "ip"));
        assertEquals(wrong.getMessage(), unknown.getMessage());
    }

    @Test
    void login_isBlockedAfterFiveFailures_evenWithTheRightPassword() {
        existingUser();
        for (int i = 0; i < 5; i++) {
            assertThrows(InvalidCredentialsException.class,
                    () -> service.login(new LoginRequest("anna@example.com", "wrong password"), "ip"));
        }
        assertThrows(TooManyLoginAttemptsException.class,
                () -> service.login(new LoginRequest("anna@example.com", PASSWORD), "ip"));
    }

    @Test
    void adminList_hasNoPasswordField() {
        List<String> fields = Arrays.stream(AdminUserDTO.class.getRecordComponents()).map(c -> c.getName().toLowerCase()).toList();
        assertTrue(fields.stream().noneMatch(f -> f.contains("password") || f.contains("hash")));
    }

    @Test
    void requests_doNotPrintThePassword() {
        assertFalse(new LoginRequest("a@b.lv", PASSWORD).toString().contains(PASSWORD));
        assertFalse(new RegisterRequest("A", "a@b.lv", PASSWORD).toString().contains(PASSWORD));
    }
}
