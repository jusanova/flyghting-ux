package com.learning.airline_reservation_system.application.security;

import com.learning.airline_reservation_system.application.exceptions.ResourceNotFoundException;
import com.learning.airline_reservation_system.persistence.entities.user.AppUser;
import com.learning.airline_reservation_system.persistence.repositories.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** The signed-in user of the current request. */
@Component
@RequiredArgsConstructor
public class CurrentUser {

    private final AppUserRepository repository;

    public Optional<AppUser> find() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof UserPrincipal principal
                ? repository.findById(principal.id())
                : Optional.empty();
    }

    public AppUser get() {
        return find().orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    /** Someone else's record answers "not found", so ids cannot be probed. */
    public void assertOwns(AppUser owner, String notFoundMessage) {
        if (owner == null || !owner.getId().equals(get().getId())) {
            throw new ResourceNotFoundException(notFoundMessage);
        }
    }
}
