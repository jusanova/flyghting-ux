package com.learning.airline_reservation_system.application.security;

import com.learning.airline_reservation_system.persistence.entities.user.Role;

import java.io.Serializable;
import java.security.Principal;

/** Kept in the server session. Holds no password data. */
public record UserPrincipal(Long id, String email, Role role) implements Principal, Serializable {

    @Override
    public String getName() {
        return email;
    }
}
