import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { fetchListings } from '../api/listingsApi';
import { useWishlist } from '../context/WishlistContext';
import ListingGrid from '../components/ListingGrid';

export default function SavedPage() {
  const { savedIds } = useWishlist();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (savedIds.length === 0) {
      setListings([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchListings({ limit: 50 }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          const all = data.listings || [];
          setListings(all.filter((item) => savedIds.includes(item.id)));
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
          return;
        }
        setError(err.message || 'Could not load saved stays');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [savedIds]);

  return (
    <main className="container home-page">
      <div className="hero-banner-row" style={{ marginBottom: 24 }}>
        <div className="hero-banner">
          <h1>Saved stays</h1>
          <p>
            {savedIds.length === 0
              ? 'Tap the heart icon on any listing to build your shortlist for future trips.'
              : `You have ${savedIds.length} ${savedIds.length === 1 ? 'property' : 'properties'} saved to your wishlist.`}
          </p>
        </div>
        <Link to="/" className="btn btn-outline">
          Explore more stays
        </Link>
      </div>

      {savedIds.length === 0 ? (
        <div className="state-box">
          <Heart size={36} className="state-icon" />
          <h3>No saved stays yet</h3>
          <p>Compare your favorite villas, cabins, and city lofts here anytime.</p>
          <Link to="/" className="btn btn-primary">
            Browse listings
          </Link>
        </div>
      ) : (
        <ListingGrid
          listings={listings}
          loading={loading}
          error={error}
          pagination={null}
          onRetry={() => setError('')}
          onResetFilters={() => {}}
          onPageChange={() => {}}
        />
      )}
    </main>
  );
}
