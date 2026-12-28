import { AlertCircle, SearchX } from 'lucide-react';
import ListingCard from './ListingCard';
import './ListingGrid.css';

function ListingSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-media shimmer" />
      <div className="skeleton-line wide shimmer" />
      <div className="skeleton-line medium shimmer" />
      <div className="skeleton-line short shimmer" />
    </div>
  );
}

export default function ListingGrid({
  listings,
  loading,
  error,
  pagination,
  onRetry,
  onResetFilters,
  onPageChange,
}) {
  if (loading) {
    return (
      <div className="listing-grid" aria-busy="true" aria-label="Loading stays">
        {Array.from({ length: 8 }).map((_, idx) => (
          <ListingSkeleton key={idx} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box" role="alert">
        <AlertCircle size={36} className="state-icon error" />
        <h3>Could not load listings</h3>
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (!listings || listings.length === 0) {
    return (
      <div className="state-box">
        <SearchX size={36} className="state-icon" />
        <h3>No matching stays found</h3>
        <p>
          Try adjusting your search keywords, relaxing price bounds, or switching property
          categories.
        </p>
        <button type="button" className="btn btn-outline" onClick={onResetFilters}>
          Clear all filters
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="listing-grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination-bar">
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
