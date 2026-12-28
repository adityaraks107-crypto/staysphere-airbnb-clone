import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Star,
  Users,
} from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import OptimizedImage from './OptimizedImage';
import './ListingCard.css';

export default function ListingCard({ listing }) {
  const { isSaved, toggleSaved } = useWishlist();
  const saved = isSaved(listing.id);

  const images =
    Array.isArray(listing.images) && listing.images.length > 0
      ? listing.images
      : [''];

  const [photoIndex, setPhotoIndex] = useState(0);
  const currentImage = images[photoIndex] || images[0];

  const hasReviews = Number(listing.reviewCount) > 0;
  const ratingText = hasReviews ? Number(listing.averageRating).toFixed(2) : 'New';
  const topAmenities = Array.isArray(listing.amenities) ? listing.amenities.slice(0, 2) : [];

  function handlePrevPhoto(event) {
    event.preventDefault();
    event.stopPropagation();
    setPhotoIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  function handleNextPhoto(event) {
    event.preventDefault();
    event.stopPropagation();
    setPhotoIndex((prev) => (prev + 1) % images.length);
  }

  function handleToggleSave(event) {
    event.preventDefault();
    event.stopPropagation();
    toggleSaved(listing.id);
  }

  return (
    <Link to={`/listings/${listing.id}`} className="listing-card">
      <div className="listing-media">
        <OptimizedImage src={currentImage} alt={listing.title} width={800} />
        <span className="property-chip">{listing.propertyType}</span>

        <button
          type="button"
          className={`wishlist-btn ${saved ? 'saved' : ''}`}
          onClick={handleToggleSave}
          aria-label={saved ? 'Remove from saved stays' : 'Save stay'}
          aria-pressed={saved}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} strokeWidth={2.2} />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              className="carousel-btn prev"
              onClick={handlePrevPhoto}
              aria-label="Previous photo"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="carousel-btn next"
              onClick={handleNextPhoto}
              aria-label="Next photo"
            >
              <ChevronRight size={16} />
            </button>
            <div className="carousel-dots" aria-hidden="true">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`carousel-dot ${idx === photoIndex ? 'active' : ''}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="listing-body">
        <div className="listing-top-row">
          <span className="listing-location">
            <MapPin size={14} />
            {listing.city}, {listing.country}
          </span>
          <span className="listing-rating" aria-label={`Rating ${ratingText}`}>
            <Star size={14} fill="currentColor" />
            {ratingText}
            {hasReviews && <span className="review-count">({listing.reviewCount})</span>}
          </span>
        </div>

        <h3 className="listing-title">{listing.title}</h3>

        <div className="listing-specs">
          <span>
            <Users size={14} />
            {listing.maxGuests} guests
          </span>
          <span>
            <BedDouble size={14} />
            {listing.bedrooms} bd
          </span>
          <span>
            <Bath size={14} />
            {listing.bathrooms} ba
          </span>
        </div>

        {topAmenities.length > 0 && (
          <div className="listing-amenity-preview">
            {topAmenities.map((item) => (
              <span key={item} className="amenity-tag">
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="listing-price">
          <strong>${Number(listing.pricePerNight).toLocaleString()}</strong>
          <span> / night</span>
        </div>
      </div>
    </Link>
  );
}
