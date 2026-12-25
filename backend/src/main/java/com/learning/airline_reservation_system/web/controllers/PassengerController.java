package com.learning.airline_reservation_system.web.controllers;

import com.learning.airline_reservation_system.persistence.dtos.passenger.CreatePassengerRequest;
import com.learning.airline_reservation_system.persistence.dtos.passenger.PassengerDTO;
import com.learning.airline_reservation_system.persistence.dtos.passenger.UpdatePassengerRequest;
import com.learning.airline_reservation_system.application.services.passenger.PassengerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/passengers")
@RequiredArgsConstructor
public class PassengerController {

    private final PassengerService service;

    @GetMapping("/{passengerId}")
    public ResponseEntity<PassengerDTO> getPassenger(@PathVariable Long passengerId) {
        return ResponseEntity.ok(service.getPassengerById(passengerId));
    }

    @GetMapping
    public ResponseEntity<List<PassengerDTO>> getPassengers() {
        return ResponseEntity.ok(service.getMyPassengers());
    }

    @PostMapping
    public ResponseEntity<PassengerDTO> createPassenger(
            @RequestBody @Valid CreatePassengerRequest request,
            UriComponentsBuilder uriBuilder
    ) {
        PassengerDTO passengerDTO = service.createPassenger(request);
        var uri = uriBuilder.path("/passengers/{passengerId}").buildAndExpand(passengerDTO.id()).toUri();
        return ResponseEntity.created(uri).body(passengerDTO);
    }

    @PutMapping("/{passengerId}")
    public ResponseEntity<PassengerDTO> updatePassenger(
            @RequestBody @Valid UpdatePassengerRequest request,
            @PathVariable Long passengerId) {
        return ResponseEntity.ok(service.updatePassenger(request, passengerId));
    }

    @DeleteMapping("/{passengerId}")
    public ResponseEntity<Void> deletePassenger(@PathVariable Long passengerId) {
        service.deletePassenger(passengerId);
        return ResponseEntity.noContent().build();
    }
}
