import { useEffect, useMemo, useState } from 'react';
import { Edit3, Star, Trash2 } from 'lucide-react';
import { fetchBookings } from '../api/bookingsApi';
import { createReview, deleteReview, updateReview } from '../api/reviewsApi';
import { useAuth } from '../context/AuthContext';
import './ReviewSection.css';

function StarPicker({ value, onChange, disabled = false }) {
  return (
    <div className="star-picker" role="radiogroup" aria-label="Rating out of 5 stars">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          disabled={disabled}
          className={`star-btn ${star <= value ? 'filled' : ''}`}
          onClick={() => onChange(star)}
        >
          <Star size={20} fill={star <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
      <span className="star-label">{value} / 5</span>
    </div>
  );
}

export default function ReviewSection({ listing, onReviewsChange, onOpenAuth }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState(listing.reviews || []);
  const [eligibleBooking, setEligibleBooking] = useState(null);
  const [eligibilityChecked, setEligibilityChecked] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  useEffect(() => {
    setReviews(listing.reviews || []);
  }, [listing.id, listing.reviews]);

  useEffect(() => {
    if (!user || user.id === listing.hostId) {
      setEligibleBooking(null);
      setEligibilityChecked(true);
      return;
    }

    const controller = new AbortController();
    const today = new Date().toISOString().slice(0, 10);

    fetchBookings({ scope: 'guest' }, controller.signal)
      .then((bookings) => {
        if (controller.signal.aborted) return;
        const match = (bookings || []).find(
          (b) =>
            b.listingId === listing.id &&
            !b.review &&
            (b.status === 'completed' || (b.status === 'confirmed' && b.checkOut <= today))
        );
        setEligibleBooking(match || null);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setEligibleBooking(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setEligibilityChecked(true);
        }
      });

    return () => controller.abort();
  }, [user, listing.id, listing.hostId, reviews.length]);

  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const key = Math.min(5, Math.max(1, Number(r.rating) || 0));
      counts[key] += 1;
    }
    return counts;
  }, [reviews]);

  const hasReviews = Number(listing.reviewCount) > 0 || reviews.length > 0;
  const averageDisplay = hasReviews
    ? Number(listing.averageRating || 0).toFixed(2)
    : 'New';

  async function handleSubmitReview(event) {
    event.preventDefault();
    if (!user) {
      onOpenAuth?.('login');
      return;
    }
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const data = await createReview({
        listingId: listing.id,
        bookingId: eligibleBooking?.id,
        rating,
        comment,
      });
      const updatedList = [data.review, ...reviews];
      setReviews(updatedList);
      setComment('');
      setRating(5);
      setEligibleBooking(null);
      setSuccessMsg('Thank you! Your review has been published.');
      onReviewsChange?.(updatedList, data.listingRating);
    } catch (err) {
      setError(err.message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(review) {
    setEditingId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setError('');
    setSuccessMsg('');
  }

  async function handleSaveEdit(reviewId) {
    setSubmitting(true);
    setError('');
    try {
      const data = await updateReview(reviewId, {
        rating: editRating,
        comment: editComment,
      });
      const updatedList = reviews.map((item) =>
        item.id === reviewId
          ? { ...item, rating: data.review.rating, comment: data.review.comment }
          : item
      );
      setReviews(updatedList);
      setEditingId(null);
      setSuccessMsg('Review updated.');
      onReviewsChange?.(updatedList, data.listingRating);
    } catch (err) {
      setError(err.message || 'Could not update review');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId) {
    setError('');
    setSuccessMsg('');
    try {
      const data = await deleteReview(reviewId);
      const updatedList = reviews.filter((item) => item.id !== reviewId);
      setReviews(updatedList);
      setSuccessMsg('Review deleted.');
      onReviewsChange?.(updatedList, data.listingRating);
    } catch (err) {
      setError(err.message || 'Could not delete review');
    }
  }

  return (
    <section className="detail-block review-section" id="reviews">
      <div className="reviews-header-row">
        <div>
          <h3>
            <Star size={18} fill="currentColor" className="heading-star" />
            {hasReviews
              ? `${averageDisplay} · ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`
              : 'Guest Reviews'}
          </h3>
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="rating-breakdown">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = distribution[star];
            const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
            return (
              <div key={star} className="breakdown-bar-row">
                <span className="bar-label">{star} ★</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="bar-count">{count}</span>
              </div>
            );
          })}
        </div>
      )}

      {error && <div className="booking-alert error" role="alert">{error}</div>}
      {successMsg && <div className="review-success">{successMsg}</div>}

      {eligibilityChecked && eligibleBooking && (
        <form className="review-form" onSubmit={handleSubmitReview}>
          <h4>Share your experience</h4>
          <p className="review-form-hint">
            You completed a stay here ({eligibleBooking.checkIn} → {eligibleBooking.checkOut}).
          </p>

          <StarPicker value={rating} onChange={setRating} disabled={submitting} />

          <textarea
            required
            minLength={3}
            maxLength={2000}
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell future guests what stood out about this stay..."
          />

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Submit review'}
          </button>
        </form>
      )}

      {eligibilityChecked && user && user.id !== listing.hostId && !eligibleBooking && (
        <p className="review-eligibility-note">
          Reviews can be submitted after completing a stay at this property.
        </p>
      )}

      {reviews.length === 0 ? (
        <p className="muted-copy">No reviews yet for this stay.</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => {
            const isAuthor = Boolean(user && (user.id === review.authorId || user.role === 'admin'));
            const isEditing = editingId === review.id;

            return (
              <article key={review.id} className="review-card">
                <div className="review-head">
                  <div>
                    <strong>{review.author?.name || 'Guest'}</strong>
                    <span className="review-date">
                      {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>

                  <div className="review-head-actions">
                    <span className="review-stars">
                      <Star size={14} fill="currentColor" /> {review.rating}/5
                    </span>
                    {isAuthor && !isEditing && (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => startEdit(review)}
                          title="Edit review"
                          aria-label="Edit review"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDelete(review.id)}
                          title="Delete review"
                          aria-label="Delete review"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="review-edit-box">
                    <StarPicker
                      value={editRating}
                      onChange={setEditRating}
                      disabled={submitting}
                    />
                    <textarea
                      rows={3}
                      minLength={3}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                    />
                    <div className="review-edit-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={submitting}
                        onClick={() => handleSaveEdit(review.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p>{review.comment}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
