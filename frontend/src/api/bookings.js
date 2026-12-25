import http from "./http";

/**
 * GET /bookings/{bookingId}
 */
export function getBookingById(bookingId) {
  return http.get(`/bookings/${bookingId}`);
}

/**
 * POST /bookings
 */
export function createBooking() {
  return http.post("/bookings");
}

/**
 * POST /bookings/{bookingId}/items
 */
export function addItemToBooking(bookingId, payload) {
  return http.post(`/bookings/${bookingId}/items`, payload);
}

/**
 * GET /bookings: bookings of the signed-in user
 */
export function getMyBookings() {
  return http.get("/bookings");
}

/**
 * DELETE /bookings/{bookingId}/items/{itemId}
 */
export function removeItemFromBooking(bookingId, itemId) {
  return http.delete(`/bookings/${bookingId}/items/${itemId}`);
}

/**
 * DELETE /bookings/{bookingId}: cancels the booking
 */
export function cancelBooking(bookingId) {
  return http.delete(`/bookings/${bookingId}`);
}
