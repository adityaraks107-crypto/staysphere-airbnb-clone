import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Edit3,
  Eye,
  Plus,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  createListing,
  deleteListing,
  fetchMyListings,
  updateListing,
} from '../api/listingsApi';
import { fetchBookings, updateBookingStatus } from '../api/bookingsApi';
import { useAuth } from '../context/AuthContext';
import OptimizedImage from '../components/OptimizedImage';
import ListingFormModal from '../components/ListingFormModal';
import './HostDashboardPage.css';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80';

export default function HostDashboardPage({ onOpenAuth }) {
  const { user, authLoading, switchRole } = useAuth();
  const [activeTab, setActiveTab] = useState('listings'); // 'listings' | 'bookings'
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [switchingRole, setSwitchingRole] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);

  const isHost = Boolean(user && (user.role === 'host' || user.role === 'admin'));

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [myListings, hostBookings] = await Promise.all([
        fetchMyListings(signal),
        fetchBookings({ scope: 'host' }, signal),
      ]);
      if (!signal?.aborted) {
        setListings(myListings || []);
        setBookings(hostBookings || []);
      }
    } catch (err) {
      if (signal?.aborted || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      setError(err.message || 'Unable to load host dashboard data');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isHost) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [authLoading, isHost, loadDashboard]);

  const stats = useMemo(() => {
    const activeCount = listings.filter((l) => l.isActive).length;
    const confirmedOrDone = bookings.filter((b) =>
      ['confirmed', 'completed'].includes(b.status)
    );
    const revenue = confirmedOrDone.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
    const rated = listings.filter((l) => Number(l.reviewCount) > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, l) => sum + Number(l.averageRating || 0), 0) / rated.length
        : 0;

    return {
      totalListings: listings.length,
      activeCount,
      totalBookings: bookings.length,
      revenue,
      avgRating,
    };
  }, [listings, bookings]);

  async function handleBecomeHost() {
    setSwitchingRole(true);
    setError('');
    try {
      await switchRole('host');
    } catch (err) {
      setError(err.message || 'Could not switch role to host');
    } finally {
      setSwitchingRole(false);
    }
  }

  async function handleSaveListing(payload) {
    if (editingListing) {
      const updated = await updateListing(editingListing.id, payload);
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } else {
      const created = await createListing(payload);
      setListings((prev) => [created, ...prev]);
    }
  }

  async function handleToggleActive(listing) {
    setError('');
    try {
      const updated = await updateListing(listing.id, { isActive: !listing.isActive });
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err.message || 'Could not update listing visibility');
    }
  }

  async function handleDeleteListing(listingId) {
    if (!window.confirm('Delete this listing and its associated bookings?')) {
      return;
    }
    setError('');
    try {
      await deleteListing(listingId);
      setListings((prev) => prev.filter((item) => item.id !== listingId));
      setBookings((prev) => prev.filter((b) => b.listingId !== listingId));
    } catch (err) {
      setError(err.message || 'Could not delete listing');
    }
  }

  async function handleBookingStatus(bookingId, status) {
    setError('');
    try {
      const updated = await updateBookingStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, status: updated.status } : item))
      );
    } catch (err) {
      setError(err.message || 'Could not update booking status');
    }
  }

  if (!authLoading && !user) {
    return (
      <main className="container host-page">
        <div className="state-box">
          <Building2 size={36} className="state-icon" />
          <h3>Sign in to access Host Dashboard</h3>
          <p>List properties, manage pricing and availability, and oversee guest stays.</p>
          <button type="button" className="btn btn-primary" onClick={() => onOpenAuth?.('login')}>
            Log in
          </button>
        </div>
      </main>
    );
  }

  if (!authLoading && user && !isHost) {
    return (
      <main className="container host-page">
        <div className="state-box">
          <Building2 size={36} className="state-icon" />
          <h3>Become a StaySphere Host</h3>
          <p>
            You are currently signed in as a <strong>guest</strong>. Switch your account role to{' '}
            <strong>host</strong> to publish listings and manage reservations.
          </p>
          {error && <p className="form-error">{error}</p>}
          <button
            type="button"
            className="btn btn-primary"
            disabled={switchingRole}
            onClick={handleBecomeHost}
          >
            {switchingRole ? 'Switching...' : 'Switch to Host account'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container host-page">
      <header className="host-header">
        <div>
          <h1>Host Dashboard</h1>
          <p>Manage your properties, track earnings, and coordinate guest check-outs.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingListing(null);
            setModalOpen(true);
          }}
        >
          <Plus size={17} />
          Add new listing
        </button>
      </header>

      <section className="stats-grid" aria-label="Host overview metrics">
        <article className="stat-card">
          <Building2 size={20} className="stat-icon" />
          <div>
            <span className="stat-label">Listings</span>
            <strong className="stat-value">
              {stats.totalListings} <small>({stats.activeCount} active)</small>
            </strong>
          </div>
        </article>
        <article className="stat-card">
          <Calendar size={20} className="stat-icon" />
          <div>
            <span className="stat-label">Reservations</span>
            <strong className="stat-value">{stats.totalBookings}</strong>
          </div>
        </article>
        <article className="stat-card">
          <DollarSign size={20} className="stat-icon" />
          <div>
            <span className="stat-label">Booked revenue</span>
            <strong className="stat-value">${stats.revenue.toLocaleString()}</strong>
          </div>
        </article>
        <article className="stat-card">
          <Star size={20} className="stat-icon" />
          <div>
            <span className="stat-label">Avg rating</span>
            <strong className="stat-value">
              {stats.avgRating > 0 ? stats.avgRating.toFixed(2) : '—'}
            </strong>
          </div>
        </article>
      </section>

      <div className="dashboard-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'listings'}
          className={`dash-tab ${activeTab === 'listings' ? 'active' : ''}`}
          onClick={() => setActiveTab('listings')}
        >
          My Listings ({listings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          className={`dash-tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          Guest Reservations ({bookings.length})
        </button>
      </div>

      {error && (
        <div className="booking-alert error" role="alert" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="trips-list">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="trip-skeleton shimmer" />
          ))}
        </div>
      ) : activeTab === 'listings' ? (
        listings.length === 0 ? (
          <div className="state-box">
            <Building2 size={36} className="state-icon" />
            <h3>No listings yet</h3>
            <p>Create your first property to start accepting guest bookings.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingListing(null);
                setModalOpen(true);
              }}
            >
              <Plus size={16} />
              Create listing
            </button>
          </div>
        ) : (
          <div className="host-listings-grid">
            {listings.map((item) => {
              const cover =
                Array.isArray(item.images) && item.images.length > 0
                  ? item.images[0]
                  : FALLBACK_IMAGE;
              return (
                <article key={item.id} className="host-listing-card">
                  <div className="host-listing-thumb">
                    <OptimizedImage
                      src={cover}
                      alt={item.title}
                      width={480}
                      sizes="(max-width: 520px) 100vw, 168px"
                    />
                    <span className={`visibility-badge ${item.isActive ? 'live' : 'paused'}`}>
                      {item.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <div className="host-listing-info">
                    <h3>{item.title}</h3>
                    <p className="host-listing-meta">
                      {item.city}, {item.country} · ${Number(item.pricePerNight).toLocaleString()}/night
                    </p>
                    <p className="host-listing-meta">
                      {Number(item.reviewCount) > 0
                        ? `★ ${Number(item.averageRating).toFixed(2)} (${item.reviewCount} reviews)`
                        : 'No reviews yet'}
                    </p>

                    <div className="host-card-actions">
                      <Link to={`/listings/${item.id}`} className="btn btn-outline btn-sm">
                        <Eye size={14} /> View
                      </Link>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingListing(item);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleToggleActive(item)}
                      >
                        {item.isActive ? 'Pause' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm cancel-btn"
                        onClick={() => handleDeleteListing(item.id)}
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : bookings.length === 0 ? (
        <div className="state-box">
          <Calendar size={36} className="state-icon" />
          <h3>No guest reservations yet</h3>
          <p>Bookings made on your properties will appear here for management.</p>
        </div>
      ) : (
        <div className="host-table-wrap">
          <table className="host-table">
            <thead>
              <tr>
                <th>Listing</th>
                <th>Guest</th>
                <th>Dates</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <Link to={`/listings/${booking.listingId}`} className="table-link">
                      {booking.listing?.title || 'Listing'}
                    </Link>
                  </td>
                  <td>
                    <div className="guest-cell">
                      <strong>{booking.guest?.name || 'Guest'}</strong>
                      <span>{booking.guest?.email}</span>
                    </div>
                  </td>
                  <td>
                    {booking.checkIn} → {booking.checkOut} ({booking.nights}n)
                  </td>
                  <td>
                    <strong>${Number(booking.totalPrice).toLocaleString()}</strong>
                  </td>
                  <td>
                    <span className={`trip-status status-${booking.status}`}>
                      {booking.status}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleBookingStatus(booking.id, 'completed')}
                        >
                          <CheckCircle2 size={14} /> Mark completed
                        </button>
                      )}
                      {['pending', 'confirmed'].includes(booking.status) && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm cancel-btn"
                          onClick={() => handleBookingStatus(booking.id, 'cancelled')}
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <ListingFormModal
          listing={editingListing}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveListing}
        />
      )}
    </main>
  );
}
