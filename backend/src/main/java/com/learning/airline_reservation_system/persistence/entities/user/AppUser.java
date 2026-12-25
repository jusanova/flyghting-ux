package com.learning.airline_reservation_system.persistence.entities.user;

import com.learning.airline_reservation_system.persistence.entities.auditable.Auditable;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** A registered customer or administrator. Only the BCrypt hash of the password is stored. */
@Entity
@Table(name = "app_user")
@Getter @Setter
public class AppUser extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;
}
