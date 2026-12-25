package com.learning.airline_reservation_system.application.services.booking;

import com.learning.airline_reservation_system.application.exceptions.NoSeatsAvailableException;
import com.learning.airline_reservation_system.application.exceptions.ResourceNotFoundException;
import com.learning.airline_reservation_system.application.security.CurrentUser;
import com.learning.airline_reservation_system.application.services.activity.ActivityService;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityType;
import com.learning.airline_reservation_system.application.mappers.BookingMapper;
import com.learning.airline_reservation_system.application.services.flight.events.publishers.FlightEventPublisher;
import com.learning.airline_reservation_system.persistence.dtos.booking.BookingDTO;
import com.learning.airline_reservation_system.persistence.dtos.booking.BookingItemDTO;
import com.learning.airline_reservation_system.persistence.dtos.booking.CreateBookingItemRequest;
import com.learning.airline_reservation_system.persistence.dtos.booking.UpdateBookingItemRequest;
import com.learning.airline_reservation_system.persistence.entities.booking.Booking;
import com.learning.airline_reservation_system.persistence.entities.booking.BookingItem;
import com.learning.airline_reservation_system.persistence.entities.booking.BookingStatus;
import com.learning.airline_reservation_system.persistence.entities.flight.Flight;
import com.learning.airline_reservation_system.persistence.entities.passenger.Passenger;
import com.learning.airline_reservation_system.persistence.repositories.BookingRepository;
import com.learning.airline_reservation_system.persistence.repositories.FlightRepository;
import com.learning.airline_reservation_system.persistence.repositories.PassengerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final String BOOKING_NOT_FOUND = "Booking not found";
    private static final String BOOKING_ITEM_NOT_FOUND = "Booking item doesn't exist";

    private final BookingRepository bookingRepository;
    private final FlightRepository flightRepository;
    private final PassengerRepository passengerRepository;

    private final BookingValidationService validationService;
    private final FlightEventPublisher flightEventPublisher;

    private final BookingMapper mapper;
    private final CurrentUser currentUser;
    private final ActivityService activity;

    @Value("${booking.pending-ttl:PT30M}")
    private Duration pendingTtl = Duration.ofMinutes(30);


    @Transactional(readOnly = true)
    public BookingDTO getBookingById(UUID bookingId) {
        return toDto(fetchBooking(bookingId));
    }

    /** Bookings of the signed-in user, newest first. Empty drafts are left out. */
    @Transactional(readOnly = true)
    public List<BookingDTO> getMyBookings() {
        return bookingRepository.findByUserIdOrderByBookingDateDesc(currentUser.get().getId()).stream()
                .filter(booking -> !booking.getBookingItems().isEmpty())
                .map(this::toDto)
                .toList();
    }


    @Transactional
    public BookingDTO createBooking() {
        Booking draft = new Booking();
        draft.setUser(currentUser.get());
        Booking booking = bookingRepository.save(draft);
        activity.log(ActivityType.BOOKING_CREATED, draft.getUser(), reference(booking));
        return mapper.toDto(booking);
    }


    @Transactional
    public BookingItemDTO addItemToBooking(UUID bookingId, CreateBookingItemRequest request) {
        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        Flight flight = fetchFlight(request.flightId());
        validationService.assertFlightIsScheduled(flight);

        Passenger passenger = fetchPassenger(request.passengerId());

        validationService.assertNoDuplicateItem(
                passenger.getId(),
                flight.getId(),
                booking
        );

        reserveSeat(flight);

        BookingItem item = mapper.createEntity(request);
        item.setBooking(booking);
        item.setFlight(flight);
        item.setPassenger(passenger);
        item.calculatePrice();

        booking.addItem(item);
        bookingRepository.flush(); // assigns the item id
        activity.log(ActivityType.PASSENGER_ADDED, booking.getUser(), reference(booking) + ", flight " + flight.getFlightNumber());
        return mapper.toItemDto(item);
    }


    @Transactional
    public BookingItemDTO updateBookingItem(UUID bookingId, Long itemId, UpdateBookingItemRequest request) {
        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        BookingItem item = fetchItem(booking, itemId);
        mapper.updateEntity(request, item);
        item.calculatePrice();
        return mapper.toItemDto(item);
    }


    @Transactional
    public BookingItemDTO changePassenger(UUID bookingId, Long itemId, Long passengerId) {
        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        BookingItem item = fetchItem(booking, itemId);

        Passenger passenger = fetchPassenger(passengerId);

        validationService.assertNoDuplicateItem(
                passengerId,
                item.getFlight().getId(),
                booking
        );

        item.setPassenger(passenger);
        return mapper.toItemDto(item);
    }


    @Transactional
    public BookingItemDTO changeFlight(UUID bookingId, Long itemId, Long flightId) {
        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        BookingItem item = fetchItem(booking, itemId);

        Flight flight = fetchFlight(flightId);
        validationService.assertFlightIsScheduled(flight);

        validationService.assertNoDuplicateItem(
                item.getPassenger().getId(),
                flightId,
                booking
        );

        reserveSeat(flight);
        releaseSeat(item.getFlight());

        item.setFlight(flight);
        item.calculatePrice();
        return mapper.toItemDto(item);
    }


    @Transactional
    public void removeItemFromBooking(UUID bookingId, Long itemId) {
        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        BookingItem item = fetchItem(booking, itemId);
        releaseSeat(item.getFlight());
        booking.removeItem(itemId);
        activity.log(ActivityType.PASSENGER_REMOVED, booking.getUser(), reference(booking) + ", flight " + item.getFlight().getFlightNumber());
    }


    @Transactional
    public void clearBooking(UUID bookingId) {

        Booking booking = fetchBooking(bookingId);
        validationService.assertBookingIsPending(booking);

        releaseSeats(booking);
        booking.clearItems();
    }


    @Transactional
    public void deleteBooking(UUID bookingId) {
        Booking booking = fetchBooking(bookingId);
        // Give seats back unless they were already released or the trip is over
        if (booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.CONFIRMED) {
            releaseSeats(booking);
        }
        booking.setStatus(BookingStatus.CANCELED);
        activity.log(ActivityType.BOOKING_CANCELED, booking.getUser(), reference(booking));
    }


    /**
     * Cancels PENDING bookings created before {@code cutoff} and gives their seats back,
     * so abandoned (never paid) bookings don't block seats forever.
     *
     * @return number of bookings canceled
     */
    @Transactional
    public int expirePendingBookings(LocalDateTime cutoff) {
        List<Booking> stale = bookingRepository.findByStatusAndBookingDateBefore(BookingStatus.PENDING, cutoff);
        stale.forEach(booking -> {
            releaseSeats(booking);
            booking.setStatus(BookingStatus.CANCELED);
        });
        return stale.size();
    }

    private void reserveSeat(Flight flight) {
        if (flightRepository.reserveSeat(flight.getId()) == 0) {
            throw new NoSeatsAvailableException(flight.getFlightNumber());
        }
        flightEventPublisher.publishUpdated(flight.getId());
    }

    private void releaseSeat(Flight flight) {
        flightRepository.releaseSeat(flight.getId());
        flightEventPublisher.publishUpdated(flight.getId());
    }

    private void releaseSeats(Booking booking) {
        List<Flight> flights = booking.getBookingItems().stream()
                .map(BookingItem::getFlight)
                .toList();
        flights.forEach(this::releaseSeat);
    }

    private BookingDTO toDto(Booking booking) {
        BookingDTO dto = mapper.toDto(booking);
        if (booking.getStatus() != BookingStatus.PENDING) {
            return dto;
        }
        Duration left = Duration.between(LocalDateTime.now(), booking.getBookingDate().plus(pendingTtl));
        return dto.withExpiresInSeconds(Math.max(0, left.toSeconds()));
    }

    /** The short booking reference that the customer sees. */
    private static String reference(Booking booking) {
        return booking.getId() == null ? "" : booking.getId().toString().substring(0, 8).toUpperCase();
    }

    /** Finds a booking of the signed-in user. */
    private Booking fetchBooking(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException(BOOKING_NOT_FOUND));
        currentUser.assertOwns(booking.getUser(), BOOKING_NOT_FOUND);
        return booking;
    }

    private BookingItem fetchItem(Booking booking, Long itemId) {
        return booking.getItem(itemId)
                .orElseThrow(() -> new ResourceNotFoundException(BOOKING_ITEM_NOT_FOUND));
    }

    private Flight fetchFlight(Long flightId) {
        return flightRepository.findById(flightId)
                .orElseThrow(() -> new ResourceNotFoundException("Flight not found"));
    }

    private Passenger fetchPassenger(Long passengerId) {
        Passenger passenger = passengerRepository.findById(passengerId)
                .orElseThrow(() -> new ResourceNotFoundException("Passenger not found"));
        currentUser.assertOwns(passenger.getUser(), "Passenger not found");
        return passenger;
    }
}
