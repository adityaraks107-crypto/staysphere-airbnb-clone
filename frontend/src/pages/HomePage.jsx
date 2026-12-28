import { useCallback, useEffect, useState } from 'react';
import { Columns2, LayoutGrid, Map as MapIcon } from 'lucide-react';
import { fetchListings } from '../api/listingsApi';
import SearchFilterBar from '../components/SearchFilterBar';
import ListingGrid from '../components/ListingGrid';
import ListingsMap from '../components/ListingsMap';
import './HomePage.css';

const DEFAULT_FILTERS = {
  search: '',
  propertyType: '',
  minPrice: '',
  maxPrice: '',
  guests: '',
  checkIn: '',
  checkOut: '',
  sort: 'newest',
  page: 1,
};

export default function HomePage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'split' | 'map'
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 280);
    return () => clearTimeout(timer);
  }, [filters]);

  const loadListings = useCallback(async (activeFilters, activeViewMode, signal) => {
    setLoading(true);
    setError('');
    try {
      const requestFilters = {
        ...activeFilters,
        limit: activeViewMode === 'grid' ? 12 : 50,
        page: activeViewMode === 'grid' ? activeFilters.page : 1,
      };
      if (
        !requestFilters.checkIn ||
        !requestFilters.checkOut ||
        requestFilters.checkOut <= requestFilters.checkIn
      ) {
        delete requestFilters.checkIn;
        delete requestFilters.checkOut;
      }
      const data = await fetchListings(requestFilters, signal);
      if (!signal?.aborted) {
        setListings(data.listings || []);
        setPagination(data.pagination || null);
      }
    } catch (err) {
      if (signal?.aborted || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      setError(err.message || 'Failed to load listings from server');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadListings(debouncedFilters, viewMode, controller.signal);
    return () => controller.abort();
  }, [debouncedFilters, viewMode, reloadNonce, loadListings]);

  function handleFilterChange(key, value) {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1,
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
    setSelectedListingId(null);
  }

  return (
    <main className="container home-page">
      <div className="hero-banner-row">
        <div className="hero-banner">
          <h1>Find your next memorable stay</h1>
          <p>
            Browse verified homes, coastal villas, mountain cabins, and city lofts directly from
            our live platform catalog.
          </p>
        </div>

        <div className="view-toggle" role="group" aria-label="Listing view mode">
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid size={16} />
            Grid
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => setViewMode('split')}
          >
            <Columns2 size={16} />
            Split
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'map' ? 'active' : ''}`}
            onClick={() => setViewMode('map')}
          >
            <MapIcon size={16} />
            Map
          </button>
        </div>
      </div>

      <SearchFilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        totalCount={pagination?.total}
      />

      {viewMode === 'grid' && (
        <ListingGrid
          listings={listings}
          loading={loading}
          error={error}
          pagination={pagination}
          onRetry={() => setReloadNonce((n) => n + 1)}
          onResetFilters={handleResetFilters}
          onPageChange={(nextPage) => handleFilterChange('page', nextPage)}
        />
      )}

      {viewMode === 'map' && (
        <div className="map-only-wrap">
          {error ? (
            <div className="state-box" role="alert">
              <h3>Could not load listings</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          ) : (
            <ListingsMap
              listings={listings}
              selectedId={selectedListingId}
              onSelectListing={setSelectedListingId}
              height={580}
            />
          )}
        </div>
      )}

      {viewMode === 'split' && (
        <div className="split-discovery-layout">
          <div className="split-grid-pane">
            <ListingGrid
              listings={listings}
              loading={loading}
              error={error}
              pagination={null}
              onRetry={() => setReloadNonce((n) => n + 1)}
              onResetFilters={handleResetFilters}
              onPageChange={(nextPage) => handleFilterChange('page', nextPage)}
            />
          </div>
          <aside className="split-map-pane">
            <ListingsMap
              listings={listings}
              selectedId={selectedListingId}
              onSelectListing={setSelectedListingId}
              height={580}
            />
          </aside>
        </div>
      )}
    </main>
  );
}
