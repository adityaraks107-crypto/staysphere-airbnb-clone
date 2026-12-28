import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Compass, MapPin, Star, Users, XCircle } from 'lucide-react';
import { fetchBookings, updateBookingStatus } from '../api/bookingsApi';
import { useAuth } from '../context/AuthContext';
import OptimizedImage from '../components/OptimizedImage';
import './BookingsPage.css';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80';

export default function BookingsPage({ onOpenAuth }) {
  const { user, authLoading } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const loadBookings = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBookings({ scope: 'guest' }, signal);
      if (!signal?.aborted) {
        setBookings(data || []);
      }
    } catch (err) {
      if (signal?.aborted || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      setError(err.message || 'Unable to load your bookings');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      setBookings([]);
      return;
    }

    const controller = new AbortController();
    loadBookings(controller.signal);
    return () => controller.abort();
  }, [user, authLoading, loadBookings]);

  async function handleCancel(bookingId) {
    setCancellingId(bookingId);
    setError('');
    try {
      const updated = await updateBookingStatus(bookingId, 'cancelled');
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, status: updated.status } : item))
      );
    } catch (err) {
      setError(err.message || 'Could not cancel booking');
    } finally {
      setCancellingId('');
    }
  }

  if (!authLoading && !user) {
    return (
      <main className="container bookings-page">
        <div className="state-box">
          <Calendar size={36} className="state-icon" />
          <h3>Sign in to see your trips</h3>
          <p>View upcoming reservations, check-in details, and past stays in one place.</p>
          <button type="button" className="btn btn-primary" onClick={() => onOpenAuth?.('login')}>
            Log in
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container bookings-page">
      <header className="bookings-header">
        <div>
          <h1>My Trips</h1>
          <p>Manage your upcoming reservations and stay history.</p>
        </div>
        <Link to="/" className="btn btn-outline">
          <Compass size={16} />
          Explore more stays
        </Link>
      </header>

      {error && (
        <div className="booking-alert error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="trips-list">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="trip-skeleton shimmer" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="state-box">
          <Calendar size={36} className="state-icon" />
          <h3>No trips booked yet</h3>
          <p>Browse our stays and pick dates on any listing to create your first reservation.</p>
          <Link to="/" className="btn btn-primary">
            Start exploring
          </Link>
        </div>
      ) : (
        <div className="trips-list">
          {bookings.map((booking) => {
            const listing = booking.listing || {};
            const image =
              Array.isArray(listing.images) && listing.images.length > 0
                ? listing.images[0]
                : FALLBACK_IMAGE;
            const canCancel = ['pending', 'confirmed'].includes(booking.status);

            return (
              <article key={booking.id} className="trip-card">
                <Link to={`/listings/${booking.listingId}`} className="trip-thumb">
                  <OptimizedImage
                    src={image}
                    alt={listing.title || 'Listing'}
                    width={480}
                    sizes="(max-width: 720px) 100vw, 240px"
                  />
                </Link>

                <div className="trip-body">
                  <div className="trip-top">
                    <div>
                      <span className={`trip-status status-${booking.status}`}>
                        {booking.status}
                      </span>
                      <Link to={`/listings/${booking.listingId}`} className="trip-title">
                        {listing.title || 'Reserved Stay'}
                      </Link>
                      {listing.city && (
                        <p className="trip-location">
                          <MapPin size={14} />
                          {listing.city}, {listing.country}
                        </p>
                      )}
                    </div>

                    <div className="trip-price">
                      <strong>${Number(booking.totalPrice).toLocaleString()}</strong>
                      <span>
                        {booking.nights} {booking.nights === 1 ? 'night' : 'nights'}
                      </span>
                    </div>
                  </div>

                  <div className="trip-meta">
                    <span>
                      <Calendar size={15} />
                      {booking.checkIn} → {booking.checkOut}
                    </span>
                    <span>
                      <Users size={15} />
                      {booking.guestsCount} {booking.guestsCount === 1 ? 'guest' : 'guests'}
                    </span>
                  </div>

                  <div className="trip-actions">
                    <Link to={`/listings/${booking.listingId}`} className="btn btn-outline">
                      View listing
                    </Link>
                    {booking.review ? (
                      <span className="trip-reviewed-badge">
                        <Star size={14} fill="currentColor" />
                        Reviewed ({booking.review.rating}/5)
                      </span>
                    ) : (
                      (booking.status === 'completed' ||
                        (booking.status === 'confirmed' &&
                          booking.checkOut <= new Date().toISOString().slice(0, 10))) && (
                        <Link
                          to={`/listings/${booking.listingId}#reviews`}
                          className="btn btn-primary"
                        >
                          <Star size={15} />
                          Write a review
                        </Link>
                      )
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="btn btn-ghost cancel-btn"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                      >
                        <XCircle size={15} />
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel booking'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
