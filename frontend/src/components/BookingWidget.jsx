import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DayPicker } from 'react-day-picker';
import { startOfToday } from 'date-fns';
import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  Loader2,
  Star,
  Users,
} from 'lucide-react';
import 'react-day-picker/style.css';
import { createBooking, fetchListingAvailability } from '../api/bookingsApi';
import { useAuth } from '../context/AuthContext';
import {
  countNights,
  findOverlappingRange,
  toDateOnlyString,
  toDisabledNightMatchers,
} from '../utils/dateUtils';
import './BookingWidget.css';

export default function BookingWidget({ listing, onOpenAuth }) {
  const { user } = useAuth();
  const [bookedRanges, setBookedRanges] = useState([]);
  const [availLoading, setAvailLoading] = useState(true);
  const [availError, setAvailError] = useState('');

  const [range, setRange] = useState(undefined);
  const [guestsCount, setGuestsCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const loadAvailability = useCallback(async (signal) => {
    setAvailLoading(true);
    setAvailError('');
    try {
      const data = await fetchListingAvailability(listing.id, signal);
      if (!signal?.aborted) {
        setBookedRanges(data.bookedRanges || []);
      }
    } catch (err) {
      if (signal?.aborted || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      setAvailError(err.message || 'Unable to load availability');
    } finally {
      if (!signal?.aborted) {
        setAvailLoading(false);
      }
    }
  }, [listing.id]);

  useEffect(() => {
    const controller = new AbortController();
    setRange(undefined);
    setConfirmedBooking(null);
    setSubmitError('');
    loadAvailability(controller.signal);
    return () => controller.abort();
  }, [loadAvailability]);

  const disabledMatchers = useMemo(
    () => [{ before: startOfToday() }, ...toDisabledNightMatchers(bookedRanges)],
    [bookedRanges]
  );

  const checkInStr = range?.from ? toDateOnlyString(range.from) : '';
  const checkOutStr = range?.to ? toDateOnlyString(range.to) : '';
  const nights = countNights(checkInStr, checkOutStr);

  const overlapConflict = useMemo(
    () => findOverlappingRange(checkInStr, checkOutStr, bookedRanges),
    [checkInStr, checkOutStr, bookedRanges]
  );

  const isOwnListing = Boolean(user && user.id === listing.hostId);
  const pricePerNight = Number(listing.pricePerNight);
  const totalPrice = nights > 0 ? Number((nights * pricePerNight).toFixed(2)) : 0;
  const hasReviews = Number(listing.reviewCount) > 0;

  function handleRangeSelect(nextRange) {
    setSubmitError('');
    setRange(nextRange);
  }

  async function handleReserve(event) {
    event.preventDefault();
    setSubmitError('');

    if (!user) {
      onOpenAuth?.('login');
      return;
    }

    if (isOwnListing) {
      setSubmitError('Hosts cannot book their own listing.');
      return;
    }

    if (!checkInStr || !checkOutStr || nights < 1) {
      setSubmitError('Please select both check-in and check-out dates (at least 1 night).');
      return;
    }

    if (overlapConflict) {
      setSubmitError(
        `Dates overlap an existing booking (${overlapConflict.checkIn} to ${overlapConflict.checkOut}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createBooking({
        listingId: listing.id,
        checkIn: checkInStr,
        checkOut: checkOutStr,
        guestsCount,
      });
      setConfirmedBooking(booking);
      setRange(undefined);
      await loadAvailability();
    } catch (err) {
      setSubmitError(err.message || 'Could not complete booking.');
      if (err.status === 409) {
        await loadAvailability();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedBooking) {
    return (
      <div className="price-card confirmation-card" aria-live="polite">
        <div className="confirmation-badge">
          <CheckCircle2 size={22} />
          <span>Booking Confirmed</span>
        </div>

        <h3>Your trip is reserved!</h3>
        <p className="confirmation-sub">
          Confirmation ID: <code>{confirmedBooking.id.slice(0, 8).toUpperCase()}</code>
        </p>

        <dl className="confirmation-summary">
          <div>
            <dt>Check-in</dt>
            <dd>{confirmedBooking.checkIn}</dd>
          </div>
          <div>
            <dt>Check-out</dt>
            <dd>{confirmedBooking.checkOut}</dd>
          </div>
          <div>
            <dt>Guests</dt>
            <dd>{confirmedBooking.guestsCount}</dd>
          </div>
          <div>
            <dt>Stay length</dt>
            <dd>
              {confirmedBooking.nights} {confirmedBooking.nights === 1 ? 'night' : 'nights'}
            </dd>
          </div>
          <div className="summary-total">
            <dt>Total</dt>
            <dd>${Number(confirmedBooking.totalPrice).toLocaleString()}</dd>
          </div>
        </dl>

        <div className="confirmation-actions">
          <Link to="/bookings" className="btn btn-primary">
            <CalendarCheck2 size={17} />
            View My Trips
          </Link>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setConfirmedBooking(null)}
          >
            Book another date range
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="price-card booking-card" onSubmit={handleReserve}>
      <div className="price-card-head">
        <div>
          <strong>${pricePerNight.toLocaleString()}</strong>
          <span> / night</span>
        </div>
        <span className="meta-item">
          <Star size={15} fill="currentColor" />
          {hasReviews ? `${Number(listing.averageRating).toFixed(2)} (${listing.reviewCount})` : 'New'}
        </span>
      </div>

      <div className="selected-dates-box">
        <div className="date-cell">
          <span className="date-label">CHECK-IN</span>
          <span className="date-value">{checkInStr || 'Select date'}</span>
        </div>
        <div className="date-cell">
          <span className="date-label">CHECK-OUT</span>
          <span className="date-value">{checkOutStr || 'Select date'}</span>
        </div>
      </div>

      {range?.from && (
        <button
          type="button"
          className="clear-dates-btn"
          onClick={() => {
            setRange(undefined);
            setSubmitError('');
          }}
        >
          Clear selected dates
        </button>
      )}

      <div className="calendar-shell">
        {availLoading ? (
          <div className="calendar-loading">
            <Loader2 size={20} className="spin" />
            <span>Checking live availability...</span>
          </div>
        ) : availError ? (
          <p className="booking-alert error">{availError}</p>
        ) : (
          <DayPicker
            mode="range"
            selected={range}
            onSelect={handleRangeSelect}
            disabled={disabledMatchers}
            excludeDisabled
            min={1}
            numberOfMonths={1}
          />
        )}
      </div>

      {bookedRanges.length > 0 && (
        <p className="availability-hint">
          Crossed-out dates are already reserved. Same-day checkout and check-in are allowed.
        </p>
      )}

      <label className="guests-select-field">
        <span className="guests-label">
          <Users size={15} />
          Guests (max {listing.maxGuests})
        </span>
        <select
          value={guestsCount}
          onChange={(e) => setGuestsCount(Number(e.target.value))}
          aria-label="Number of guests"
        >
          {Array.from({ length: listing.maxGuests }, (_, i) => i + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'guest' : 'guests'}
            </option>
          ))}
        </select>
      </label>

      {overlapConflict && (
        <div className="booking-alert error" role="alert">
          <AlertTriangle size={16} />
          <span>
            Selected dates conflict with an existing booking ({overlapConflict.checkIn} to{' '}
            {overlapConflict.checkOut}).
          </span>
        </div>
      )}

      {isOwnListing && (
        <div className="booking-alert warn">
          <AlertTriangle size={16} />
          <span>You are the host of this listing and cannot book it.</span>
        </div>
      )}

      {submitError && (
        <div className="booking-alert error" role="alert">
          <AlertTriangle size={16} />
          <span>{submitError}</span>
        </div>
      )}

      {nights > 0 && (
        <div className="price-breakdown">
          <div className="breakdown-row">
            <span>
              ${pricePerNight.toLocaleString()} × {nights} {nights === 1 ? 'night' : 'nights'}
            </span>
            <span>${totalPrice.toLocaleString()}</span>
          </div>
          <div className="breakdown-row total">
            <strong>Total</strong>
            <strong>${totalPrice.toLocaleString()}</strong>
          </div>
        </div>
      )}

      <button
        type="submit"
        className="btn btn-primary reserve-btn"
        disabled={
          submitting ||
          availLoading ||
          isOwnListing ||
          Boolean(overlapConflict) ||
          (Boolean(user) && nights < 1)
        }
      >
        {submitting
          ? 'Confirming reservation...'
          : !user
            ? 'Log in to reserve'
            : nights < 1
              ? 'Select check-in & check-out'
              : 'Reserve stay'}
      </button>
    </form>
  );
}
