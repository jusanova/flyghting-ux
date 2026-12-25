package com.learning.airline_reservation_system.application.services.weather;

import com.learning.airline_reservation_system.application.exceptions.*;
import com.learning.airline_reservation_system.persistence.dtos.weather.WeatherDTO;
import com.learning.airline_reservation_system.persistence.entities.airport.Airport;
import com.learning.airline_reservation_system.persistence.entities.city.City;
import com.learning.airline_reservation_system.persistence.entities.country.Country;
import com.learning.airline_reservation_system.persistence.repositories.AirportRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class WeatherServiceTest {

    private static final String BODY = """
            {"weather":[{"main":"Clouds","description":"broken clouds"}],
             "main":{"temp":4.6,"feels_like":0.7},"wind":{"speed":5.4}}""";

    private final AirportRepository airports = mock(AirportRepository.class);
    private final RestClient.Builder builder = RestClient.builder().baseUrl("https://weather.test");
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

    @BeforeEach
    void setup() {
        Country country = new Country();
        country.setCode("BE");
        City city = new City();
        city.setName("Brussels");
        city.setCountry(country);
        Airport airport = new Airport();
        airport.setIata("BRU");
        airport.setCity(city);
        when(airports.findByIataIgnoreCase("BRU")).thenReturn(Optional.of(airport));
    }

    private WeatherService service(String key) {
        return new WeatherService(airports, builder, key, Clock.systemUTC());
    }

    @Test
    void mapsTheAnswerAndCachesIt() {
        server.expect(ExpectedCount.once(), queryParam("q", "Brussels%2CBE"))
                .andRespond(withSuccess("[{\"lat\":50.85,\"lon\":4.35}]", MediaType.APPLICATION_JSON));
        server.expect(ExpectedCount.once(), queryParam("lat", "50.85"))
                .andRespond(withSuccess(BODY, MediaType.APPLICATION_JSON));
        WeatherService service = service("test-key");

        assertEquals(new WeatherDTO("Brussels", "BE", 5, 1, 5, "Clouds", "broken clouds"), service.current("BRU"));
        service.current("BRU");
        server.verify();
    }

    @Test
    void providerError_becomesWeatherUnavailable() {
        server.expect(queryParam("appid", "test-key")).andRespond(withServerError());
        assertThrows(WeatherUnavailableException.class, () -> service("test-key").current("BRU"));
    }

    @Test
    void unknownCity_becomesWeatherUnavailable() {
        server.expect(queryParam("q", "Brussels%2CBE")).andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        assertThrows(WeatherUnavailableException.class, () -> service("test-key").current("BRU"));
    }

    @Test
    void missingKey_doesNotCallTheProvider() {
        assertThrows(WeatherUnavailableException.class, () -> service("").current("BRU"));
        server.verify();
    }

    @Test
    void unknownAirport_isNotFound() {
        assertThrows(ResourceNotFoundException.class, () -> service("test-key").current("XXX"));
    }
}
