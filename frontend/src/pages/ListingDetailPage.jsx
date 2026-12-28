import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CheckCircle2,
  Heart,
  MapPin,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { fetchListingById } from '../api/listingsApi';
import { useWishlist } from '../context/WishlistContext';
import OptimizedImage from '../components/OptimizedImage';
import BookingWidget from '../components/BookingWidget';
import ListingsMap from '../components/ListingsMap';
import ReviewSection from '../components/ReviewSection';
import './ListingDetailPage.css';

export default function ListingDetailPage({ onOpenAuth }) {
  const { id } = useParams();
  const { hash } = useLocation();
  const { isSaved, toggleSaved } = useWishlist();
  const [listing, setListing] = useState(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setActivePhotoIndex(0);

    fetchListingById(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setListing(data);
        }
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          err.name === 'CanceledError' ||
          err.code === 'ERR_CANCELED'
        ) {
          return;
        }
        setError(err.message || 'Could not load listing details');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!loading && listing && hash === '#reviews') {
      const target = document.getElementById('reviews');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [loading, listing, hash]);

  if (loading) {
    return (
      <main className="container detail-page">
        <div className="detail-skeleton shimmer" />
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="container detail-page">
        <div className="state-box">
          <h3>Listing unavailable</h3>
          <p>{error || 'We could not find the stay you requested.'}</p>
          <Link to="/" className="btn btn-outline">
            <ArrowLeft size={16} />
            Back to all listings
          </Link>
        </div>
      </main>
    );
  }

  const images =
    Array.isArray(listing.images) && listing.images.length > 0
      ? listing.images
      : [''];
  const amenities = Array.isArray(listing.amenities) ? listing.amenities : [];
  const hasReviews = Number(listing.reviewCount) > 0;
  const saved = isSaved(listing.id);

  function handleReviewsChange(updatedReviews, listingRating) {
    setListing((prev) =>
      prev
        ? {
            ...prev,
            reviews: updatedReviews,
            averageRating: listingRating?.averageRating ?? prev.averageRating,
            reviewCount: listingRating?.reviewCount ?? updatedReviews.length,
          }
        : prev
    );
  }

  return (
    <main className="container detail-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} />
        Back to listings
      </Link>

      <header className="detail-header detail-header-row">
        <div>
          <span className="detail-type">{listing.propertyType}</span>
          <h1>{listing.title}</h1>
          <div className="detail-submeta">
            <span className="meta-item">
              <Star size={16} fill="currentColor" />
              {hasReviews ? `${Number(listing.averageRating).toFixed(2)} (${listing.reviewCount} reviews)` : 'New listing'}
            </span>
            <span className="meta-dot">•</span>
            <span className="meta-item">
              <MapPin size={16} />
              {listing.address}, {listing.city}, {listing.country}
            </span>
          </div>
        </div>
        <button
          type="button"
          className={`btn btn-outline detail-save-btn ${saved ? 'saved' : ''}`}
          onClick={() => toggleSaved(listing.id)}
          aria-pressed={saved}
        >
          <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Saved' : 'Save'}
        </button>
      </header>

      <section className="gallery-grid" aria-label="Listing photos">
        <div className="gallery-primary">
          <OptimizedImage
            src={images[activePhotoIndex] || images[0]}
            alt={listing.title}
            width={1200}
            sizes="(max-width: 768px) 100vw, 68vw"
            priority
          />
          {images.length > 1 && (
            <span className="photo-counter">
              {activePhotoIndex + 1} / {images.length}
            </span>
          )}
        </div>
        {images.length > 1 && (
          <div className="gallery-thumbs">
            {images.map((src, index) => (
              <button
                key={index}
                type="button"
                className={`gallery-thumb-btn ${index === activePhotoIndex ? 'active' : ''}`}
                onClick={() => setActivePhotoIndex(index)}
                aria-label={`View photo ${index + 1}`}
              >
                <OptimizedImage
                  src={src}
                  alt={`${listing.title} view ${index + 1}`}
                  width={480}
                  sizes="(max-width: 768px) 120px, 32vw"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="host-summary">
            <div>
              <h2>Hosted by {listing.host?.name || 'Verified Host'}</h2>
              <div className="spec-pills">
                <span>
                  <Users size={16} /> {listing.maxGuests} guests
                </span>
                <span>
                  <BedDouble size={16} /> {listing.bedrooms} bedrooms
                </span>
                <span>
                  <Bath size={16} /> {listing.bathrooms} bathrooms
                </span>
              </div>
            </div>
            <UserCheck size={28} className="host-badge-icon" />
          </section>

          <section className="detail-block">
            <h3>About this space</h3>
            <p className="detail-description">{listing.description}</p>
          </section>

          {amenities.length > 0 && (
            <section className="detail-block">
              <h3>What this place offers</h3>
              <ul className="amenities-list">
                {amenities.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="detail-block">
            <h3>Where you&apos;ll be</h3>
            <p className="muted-copy" style={{ marginBottom: 12 }}>
              {listing.address}, {listing.city}, {listing.country}
            </p>
            <ListingsMap listings={[listing]} singleListing height={320} />
          </section>

          <ReviewSection
            listing={listing}
            onReviewsChange={handleReviewsChange}
            onOpenAuth={onOpenAuth}
          />
        </div>

        <aside className="booking-sidebar">
          <BookingWidget listing={listing} onOpenAuth={onOpenAuth} />
        </aside>
      </div>
    </main>
  );
}
