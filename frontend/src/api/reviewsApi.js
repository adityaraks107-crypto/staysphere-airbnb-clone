import apiClient from './client';

/**
 * Fetch reviews for a specific listing.
 */
export async function fetchListingReviews(listingId, signal) {
  const response = await apiClient.get(`/listings/${listingId}/reviews`, { signal });
  return response.data.data.reviews;
}

/**
 * Submit a review for a completed stay. Returns created review + aggregated listing rating.
 */
export async function createReview({ listingId, bookingId, rating, comment }) {
  const response = await apiClient.post('/reviews', {
    listingId,
    bookingId,
    rating,
    comment,
  });
  return response.data.data;
}

/**
 * Update an existing review owned by the signed-in guest.
 */
export async function updateReview(reviewId, { rating, comment }) {
  const response = await apiClient.patch(`/reviews/${reviewId}`, {
    rating,
    comment,
  });
  return response.data.data;
}

/**
 * Delete a review owned by the signed-in guest.
 */
export async function deleteReview(reviewId) {
  const response = await apiClient.delete(`/reviews/${reviewId}`);
  return response.data.data;
}
