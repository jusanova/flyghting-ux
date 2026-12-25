package com.learning.airline_reservation_system.persistence.repositories;

import com.learning.airline_reservation_system.persistence.entities.passenger.Passenger;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PassengerRepository extends JpaRepository<Passenger, Long> {

    List<Passenger> findByUserIdOrderByIdDesc(Long userId);

    Optional<Passenger> findByUserIdAndPassportNumber(Long userId, String passportNumber);
}
