package com.learning.airline_reservation_system.web.controllers;

import com.learning.airline_reservation_system.application.security.CurrentUser;
import com.learning.airline_reservation_system.application.security.UserPrincipal;
import com.learning.airline_reservation_system.application.services.activity.ActivityService;
import com.learning.airline_reservation_system.application.services.user.UserService;
import com.learning.airline_reservation_system.persistence.dtos.user.LoginRequest;
import com.learning.airline_reservation_system.persistence.dtos.user.RegisterRequest;
import com.learning.airline_reservation_system.persistence.dtos.user.UserDTO;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityType;
import com.learning.airline_reservation_system.persistence.entities.user.AppUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final CurrentUser currentUser;
    private final ActivityService activity;
    private final SecurityContextRepository contextRepository;
    private final CsrfTokenRepository csrfTokenRepository;

    /** The signed-in user, or 204 for a guest. Also sets the CSRF cookie. */
    @GetMapping("/me")
    public ResponseEntity<UserDTO> me() {
        return currentUser.find()
                .map(user -> ResponseEntity.ok(toDto(user)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/register")
    public ResponseEntity<UserDTO> register(@RequestBody @Valid RegisterRequest body,
                                            HttpServletRequest request, HttpServletResponse response) {
        AppUser user = userService.register(body);
        startSession(user, request, response);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(user));
    }

    @PostMapping("/login")
    public ResponseEntity<UserDTO> login(@RequestBody @Valid LoginRequest body,
                                         HttpServletRequest request, HttpServletResponse response) {
        AppUser user = userService.login(body, request.getRemoteAddr());
        startSession(user, request, response);
        return ResponseEntity.ok(toDto(user));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        currentUser.find().ifPresent(user -> activity.log(ActivityType.LOGOUT, user, null));
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        rotateCsrfToken(request, response);
        return ResponseEntity.noContent().build();
    }

    private void startSession(AppUser user, HttpServletRequest request, HttpServletResponse response) {
        // A new session id after sign-in prevents session fixation
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        request.getSession(true);

        var principal = new UserPrincipal(user.getId(), user.getEmail(), user.getRole());
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);
        rotateCsrfToken(request, response);
    }

    private void rotateCsrfToken(HttpServletRequest request, HttpServletResponse response) {
        csrfTokenRepository.saveToken(csrfTokenRepository.generateToken(request), request, response);
    }

    private static UserDTO toDto(AppUser user) {
        return new UserDTO(user.getId(), user.getEmail(), user.getFullName(), user.getRole().name());
    }
}
