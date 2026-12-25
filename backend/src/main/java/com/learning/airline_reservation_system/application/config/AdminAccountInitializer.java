package com.learning.airline_reservation_system.application.config;

import com.learning.airline_reservation_system.application.services.user.UserService;
import com.learning.airline_reservation_system.persistence.entities.user.Role;
import com.learning.airline_reservation_system.persistence.repositories.AppUserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Creates the first administrator from ADMIN_EMAIL and ADMIN_PASSWORD. Without them no admin exists. */
@Slf4j
@Component
public class AdminAccountInitializer implements ApplicationRunner {

    private final UserService userService;
    private final AppUserRepository users;
    private final String email;
    private final String password;

    public AdminAccountInitializer(UserService userService, AppUserRepository users,
                                   @Value("${app.admin.email:}") String email,
                                   @Value("${app.admin.password:}") String password) {
        this.userService = userService;
        this.users = users;
        this.email = email.strip().toLowerCase();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank() || users.existsByEmail(email)) {
            return;
        }
        if (password.length() < 10) {
            throw new IllegalStateException("ADMIN_PASSWORD must have at least 10 characters");
        }
        userService.create("Administrator", email, password, Role.ADMIN);
        log.info("Administrator account created");
    }
}
