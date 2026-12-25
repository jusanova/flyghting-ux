package com.learning.airline_reservation_system.web.controllers;

import com.learning.airline_reservation_system.application.services.weather.WeatherService;
import com.learning.airline_reservation_system.persistence.dtos.weather.WeatherDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/weather")
@RequiredArgsConstructor
public class WeatherController {

    private final WeatherService service;

    @GetMapping("/{iata}")
    public WeatherDTO current(@PathVariable String iata) {
        return service.current(iata);
    }
}
