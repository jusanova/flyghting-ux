package com.learning.airline_reservation_system.application.services.user;

import com.learning.airline_reservation_system.application.exceptions.InvalidCredentialsException;
import com.learning.airline_reservation_system.application.exceptions.ResourceAlreadyExists;
import com.learning.airline_reservation_system.application.exceptions.TooManyLoginAttemptsException;
import com.learning.airline_reservation_system.application.security.LoginAttemptService;
import com.learning.airline_reservation_system.application.services.activity.ActivityService;
import com.learning.airline_reservation_system.persistence.dtos.user.AdminUserDTO;
import com.learning.airline_reservation_system.persistence.dtos.user.LoginRequest;
import com.learning.airline_reservation_system.persistence.dtos.user.RegisterRequest;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityType;
import com.learning.airline_reservation_system.persistence.entities.user.AppUser;
import com.learning.airline_reservation_system.persistence.entities.user.Role;
import com.learning.airline_reservation_system.persistence.repositories.AppUserRepository;
import com.learning.airline_reservation_system.persistence.repositories.BookingRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class UserService {

    private final AppUserRepository users;
    private final BookingRepository bookings;
    private final PasswordEncoder encoder;
    private final LoginAttemptService attempts;
    private final ActivityService activity;
    private final String dummyHash;

    public UserService(AppUserRepository users, BookingRepository bookings, PasswordEncoder encoder,
                       LoginAttemptService attempts, ActivityService activity) {
        this.users = users;
        this.bookings = bookings;
        this.encoder = encoder;
        this.attempts = attempts;
        this.activity = activity;
        this.dummyHash = encoder.encode("unknown-user-placeholder");
    }

    @Transactional
    public AppUser register(RegisterRequest request) {
        AppUser user = create(request.fullName(), request.email(), request.password(), Role.USER);
        activity.log(ActivityType.REGISTER, user, null);
        return user;
    }

    @Transactional
    public AppUser create(String fullName, String email, String password, Role role) {
        if (users.existsByEmail(email)) {
            throw new ResourceAlreadyExists("An account with this email already exists. Try signing in.");
        }
        AppUser user = new AppUser();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(password));
        user.setRole(role);
        return users.save(user);
    }

    /** Same answer and similar response time whether the email or the password is wrong. */
    public AppUser login(LoginRequest request, String clientAddress) {
        String key = request.email() + "|" + clientAddress;
        if (attempts.isBlocked(key)) {
            throw new TooManyLoginAttemptsException();
        }

        AppUser user = users.findByEmail(request.email()).orElse(null);
        boolean matches = encoder.matches(request.password(), user == null ? dummyHash : user.getPasswordHash());
        if (user == null || !matches) {
            attempts.failed(key);
            activity.log(ActivityType.LOGIN_FAILED, user, null);
            throw new InvalidCredentialsException();
        }

        attempts.succeeded(key);
        activity.log(ActivityType.LOGIN, user, null);
        return user;
    }

    @Transactional(readOnly = true)
    public List<AdminUserDTO> listForAdmin() {
        return users.findAll().stream()
                .sorted(Comparator.comparing(AppUser::getId).reversed())
                .map(u -> new AdminUserDTO(u.getId(), u.getEmail(), u.getFullName(), u.getRole().name(),
                        u.getCreatedAt(), bookings.countByUserId(u.getId())))
                .toList();
    }
}
