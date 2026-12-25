package com.learning.airline_reservation_system.application.config;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch._types.HealthStatus;
import co.elastic.clients.elasticsearch.core.BulkRequest;
import co.elastic.clients.elasticsearch.core.BulkResponse;
import com.learning.airline_reservation_system.application.mappers.flight.FlightSearchMapper;
import com.learning.airline_reservation_system.persistence.documents.FlightSearchDocument;
import com.learning.airline_reservation_system.persistence.entities.flight.Flight;
import com.learning.airline_reservation_system.persistence.repositories.FlightRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static com.learning.airline_reservation_system.application.services.flight.events.listeners.FlightSearchEventHandler.INDEX;

/**
 * On startup, creates the "flights" search index (mapping from elasticsearch/flights-index.json)
 * if it is missing, and fills it from the flight table. A complete index (as many documents as
 * flights) is left as it is; an empty or partly filled one, e.g. after a start that was cut off,
 * is filled again. Documents use the flight id, so a reload overwrites instead of duplicating.
 * Elasticsearch can take minutes to boot, so this first waits until it answers (see READY_TIMEOUT).
 * To rebuild from scratch, delete the index and restart: curl -X DELETE localhost:9200/flights
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class FlightSearchIndexInitializer implements ApplicationRunner {

    private static final Duration READY_TIMEOUT = Duration.ofMinutes(2);
    private static final Duration RETRY_PAUSE = Duration.ofSeconds(5);

    private final ElasticsearchClient client;
    private final FlightRepository flightRepository;
    private final FlightSearchMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public void run(ApplicationArguments args) throws IOException {
        waitForElasticsearch();

        if (client.indices().exists(e -> e.index(INDEX)).value()) {
            long indexed = client.count(c -> c.index(INDEX)).count();
            long stored = flightRepository.count();
            if (indexed == stored) {
                log.info("Search index '{}' already has all {} flights, skipping initial load", INDEX, indexed);
                return;
            }
            // An earlier load was interrupted (e.g. Elasticsearch went away mid-start): fill it again
            log.warn("Search index '{}' has {} flights, the flight table has {}; loading it again",
                    INDEX, indexed, stored);
        } else {
            try (InputStream mapping = new ClassPathResource("elasticsearch/flights-index.json").getInputStream()) {
                client.indices().create(c -> c.index(INDEX).withJson(mapping));
            }
        }

        List<Flight> flights = flightRepository.findAll();
        if (flights.isEmpty()) {
            log.warn("Search index '{}' created, but the flight table is empty", INDEX);
            return;
        }

        BulkRequest.Builder bulk = new BulkRequest.Builder().refresh(co.elastic.clients.elasticsearch._types.Refresh.True);
        for (Flight flight : flights) {
            FlightSearchDocument doc = mapper.toDocument(flight);
            bulk.operations(op -> op.index(i -> i.index(INDEX).id(String.valueOf(doc.getId())).document(doc)));
        }

        BulkResponse response = client.bulk(bulk.build());
        if (response.errors()) {
            response.items().stream()
                    .filter(item -> item.error() != null)
                    .limit(5)
                    .forEach(item -> log.error("Indexing flight {} failed: {}", item.id(), item.error().reason()));
            throw new IllegalStateException("Initial load of search index '" + INDEX + "' had errors");
        }
        log.info("Search index '{}' created with {} flights", INDEX, flights.size());
    }

    /** Blocks until the cluster is at least yellow, or fails after READY_TIMEOUT. */
    private void waitForElasticsearch() {
        Instant deadline = Instant.now().plus(READY_TIMEOUT);
        while (true) {
            String problem;
            try {
                boolean timedOut = client.cluster()
                        .health(h -> h.waitForStatus(HealthStatus.Yellow).timeout(t -> t.time("5s")))
                        .timedOut();
                if (!timedOut) return;
                problem = "cluster not yellow yet";
            } catch (IOException | RuntimeException e) {
                problem = e.getClass().getSimpleName() + ": " + e.getMessage();
            }

            if (Instant.now().isAfter(deadline)) {
                throw new IllegalStateException("Elasticsearch did not become ready within " + READY_TIMEOUT
                        + " (" + problem + "). Is the container running? docker compose up -d");
            }
            log.info("Waiting for Elasticsearch ({}), retrying in {}s", problem, RETRY_PAUSE.toSeconds());
            try {
                Thread.sleep(RETRY_PAUSE);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting for Elasticsearch", e);
            }
        }
    }
}
