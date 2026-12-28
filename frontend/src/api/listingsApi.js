import apiClient from './client';

/**
 * Fetch paginated, filtered listings from the live Express API.
 * Strips empty filter keys so query strings stay clean.
 */
export async function fetchListings(filters = {}, signal) {
  const params = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params[key] = value;
    }
  }
  const response = await apiClient.get('/listings', { params, signal });
  return response.data.data;
}

/**
 * Fetch a single listing with host summary, reviews, and active booked intervals.
 */
export async function fetchListingById(listingId, signal) {
  const response = await apiClient.get(`/listings/${listingId}`, { signal });
  return response.data.data.listing;
}

/**
 * Fetch all listings owned by the signed-in host.
 */
export async function fetchMyListings(signal) {
  const response = await apiClient.get('/listings/host/mine', { signal });
  return response.data.data.listings;
}

/**
 * Create a new listing as a host.
 */
export async function createListing(payload) {
  const response = await apiClient.post('/listings', payload);
  return response.data.data.listing;
}

/**
 * Update an existing listing owned by the signed-in host.
 */
export async function updateListing(listingId, payload) {
  const response = await apiClient.patch(`/listings/${listingId}`, payload);
  return response.data.data.listing;
}

/**
 * Delete a listing owned by the signed-in host.
 */
export async function deleteListing(listingId) {
  const response = await apiClient.delete(`/listings/${listingId}`);
  return response.data;
}
