import apiClient from './client';

/**
 * Fetch active booked [checkIn, checkOut) ranges for a listing.
 */
export async function fetchListingAvailability(listingId, signal) {
  const response = await apiClient.get(`/bookings/availability/${listingId}`, { signal });
  return response.data.data;
}

/**
 * Create a new booking inside a backend database transaction with overlap validation.
 */
export async function createBooking({ listingId, checkIn, checkOut, guestsCount }) {
  const response = await apiClient.post('/bookings', {
    listingId,
    checkIn,
    checkOut,
    guestsCount,
  });
  return response.data.data.booking;
}

/**
 * Fetch bookings belonging to the signed-in user (guest or host scope).
 */
export async function fetchBookings({ scope = 'guest', status } = {}, signal) {
  const params = { scope };
  if (status) params.status = status;
  const response = await apiClient.get('/bookings', { params, signal });
  return response.data.data.bookings;
}

/**
 * Cancel or update a booking's status.
 */
export async function updateBookingStatus(bookingId, status) {
  const response = await apiClient.patch(`/bookings/${bookingId}`, { status });
  return response.data.data.booking;
}
