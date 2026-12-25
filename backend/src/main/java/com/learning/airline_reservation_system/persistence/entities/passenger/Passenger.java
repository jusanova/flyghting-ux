package com.learning.airline_reservation_system.persistence.entities.passenger;

import com.learning.airline_reservation_system.persistence.entities.auditable.Auditable;
import com.learning.airline_reservation_system.persistence.entities.country.Country;
import com.learning.airline_reservation_system.persistence.entities.user.AppUser;
import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Getter @Setter
@EqualsAndHashCode(callSuper = false, onlyExplicitlyIncluded = true)
public class Passenger extends Auditable {

    @Id
    @EqualsAndHashCode.Include
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "passenger_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private AppUser user;

    @Column(name = "first_name", nullable = false)
    private String firstname;

    @Column(name = "last_name", nullable = false)
    private String lastname;

    @Column(nullable = false)
    private LocalDate dateOfBirth;

    @Enumerated(value = EnumType.STRING)
    @Column(nullable = false)
    private Gender gender;

    @ManyToOne
    @JoinColumn(name = "country_id", nullable = false)
    private Country country;

    @Column(nullable = false)
    private String passportNumber;

    @Column(name = "document_expiry")
    private LocalDate documentExpDate;
}