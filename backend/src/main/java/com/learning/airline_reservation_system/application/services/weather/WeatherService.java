package com.learning.airline_reservation_system.application.services.weather;

import com.learning.airline_reservation_system.application.exceptions.ResourceNotFoundException;
import com.learning.airline_reservation_system.application.exceptions.WeatherUnavailableException;
import com.learning.airline_reservation_system.persistence.dtos.weather.WeatherDTO;
import com.learning.airline_reservation_system.persistence.entities.airport.Airport;
import com.learning.airline_reservation_system.persistence.repositories.AirportRepository;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Current weather from OpenWeather. The request is made by the server, so the API key
 * (OPENWEATHER_API_KEY) never reaches the browser. Answers are cached for 10 minutes.
 */
@Slf4j
@Service
public class WeatherService {

    static final Duration CACHE_TTL = Duration.ofMinutes(10);

    private record Cached(WeatherDTO weather, Instant loadedAt) {
    }

    private final Map<String, Cached> cache = new ConcurrentHashMap<>();
    private final AirportRepository airports;
    private final RestClient client;
    private final String apiKey;
    private final Clock clock;

    @Autowired
    public WeatherService(AirportRepository airports,
                          @Value("${app.weather.base-url}") String baseUrl,
                          @Value("${app.weather.api-key:}") String apiKey) {
        this(airports, RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory()), apiKey, Clock.systemUTC());
    }

    WeatherService(AirportRepository airports, RestClient.Builder builder, String apiKey, Clock clock) {
        this.airports = airports;
        this.client = builder.build();
        this.apiKey = apiKey;
        this.clock = clock;
    }

    private static SimpleClientHttpRequestFactory requestFactory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(4));
        return factory;
    }

    public WeatherDTO current(String iata) {
        Airport airport = airports.findByIataIgnoreCase(iata.strip())
                .orElseThrow(() -> new ResourceNotFoundException("Airport not found"));

        Cached cached = cache.get(airport.getIata());
        if (cached != null && cached.loadedAt().plus(CACHE_TTL).isAfter(clock.instant())) {
            return cached.weather();
        }
        if (apiKey.isBlank()) {
            log.warn("OPENWEATHER_API_KEY is not set, weather is switched off");
            throw new WeatherUnavailableException();
        }

        WeatherDTO weather = load(airport);
        cache.put(airport.getIata(), new Cached(weather, clock.instant()));
        return weather;
    }

    private WeatherDTO load(Airport airport) {
        String city = airport.getCity().getName();
        String country = airport.getCity().getCountry().getCode();
        try {
            // City name -> coordinates -> weather, as OpenWeather recommends
            JsonNode places = client.get()
                    .uri("/geo/1.0/direct?q={q}&limit=1&appid={key}", city + "," + country, apiKey)
                    .retrieve()
                    .body(JsonNode.class);
            if (places == null || !places.path(0).has("lat")) {
                throw new WeatherUnavailableException();
            }
            JsonNode body = client.get()
                    .uri("/data/2.5/weather?lat={lat}&lon={lon}&units=metric&appid={key}",
                            places.path(0).path("lat").asDouble(), places.path(0).path("lon").asDouble(), apiKey)
                    .retrieve()
                    .body(JsonNode.class);
            if (body == null || !body.path("main").has("temp")) {
                throw new WeatherUnavailableException();
            }
            JsonNode sky = body.path("weather").path(0);
            return new WeatherDTO(city, country,
                    (int) Math.round(body.path("main").path("temp").asDouble()),
                    (int) Math.round(body.path("main").path("feels_like").asDouble()),
                    (int) Math.round(body.path("wind").path("speed").asDouble()),
                    sky.path("main").asText(""),
                    sky.path("description").asText(""));
        } catch (RestClientException e) {
            // Only the type is logged: the message could contain the request address
            log.warn("Weather request for {} failed: {}", airport.getIata(), e.getClass().getSimpleName());
            throw new WeatherUnavailableException();
        }
    }
}
