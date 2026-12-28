import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import './SearchFilterBar.css';

const PROPERTY_CATEGORIES = [
  { value: '', label: 'All stays' },
  { value: 'apartment', label: 'Apartments' },
  { value: 'house', label: 'Houses' },
  { value: 'villa', label: 'Villas' },
  { value: 'cabin', label: 'Cabins' },
  { value: 'loft', label: 'Lofts' },
  { value: 'studio', label: 'Studios' },
];

export default function SearchFilterBar({
  filters,
  onFilterChange,
  onReset,
  totalCount,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.propertyType ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.guests ||
      filters.checkIn ||
      filters.checkOut ||
      filters.sort !== 'newest'
  );

  return (
    <section className="search-section" aria-label="Search and filter listings">
      <div className="search-top-bar">
        <div className="search-input-wrap">
          <Search size={18} className="search-icon" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            placeholder="Search by city, country, address, or listing title..."
            aria-label="Search listings"
          />
        </div>

        <div className="search-controls">
          <label className="inline-control">
            <span>Guests</span>
            <select
              value={filters.guests}
              onChange={(e) => onFilterChange('guests', e.target.value)}
              aria-label="Minimum guests"
            >
              <option value="">Any</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="4">4+</option>
              <option value="6">6+</option>
            </select>
          </label>

          <label className="inline-control">
            <span>Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => onFilterChange('sort', e.target.value)}
              aria-label="Sort listings"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </label>

          <button
            type="button"
            className={`btn btn-outline filter-toggle ${showAdvanced ? 'active' : ''}`}
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            <SlidersHorizontal size={16} />
            Filters
          </button>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost reset-btn" onClick={onReset}>
              <RotateCcw size={15} />
              Reset
            </button>
          )}
        </div>
      </div>

      {showAdvanced && (
        <div className="advanced-drawer">
          <label className="price-field">
            <span>Min price / night ($)</span>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => onFilterChange('minPrice', e.target.value)}
            />
          </label>
          <label className="price-field">
            <span>Max price / night ($)</span>
            <input
              type="number"
              min="0"
              placeholder="1000"
              value={filters.maxPrice}
              onChange={(e) => onFilterChange('maxPrice', e.target.value)}
            />
          </label>
          <label className="price-field">
            <span>Check-in (availability)</span>
            <input
              type="date"
              value={filters.checkIn}
              onChange={(e) => onFilterChange('checkIn', e.target.value)}
            />
          </label>
          <label className="price-field">
            <span>Check-out (availability)</span>
            <input
              type="date"
              min={filters.checkIn || undefined}
              value={filters.checkOut}
              onChange={(e) => onFilterChange('checkOut', e.target.value)}
            />
          </label>
        </div>
      )}

      <div className="category-row">
        <div className="category-pills" role="tablist" aria-label="Property types">
          {PROPERTY_CATEGORIES.map((category) => {
            const isSelected = filters.propertyType === category.value;
            return (
              <button
                key={category.value || 'all'}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`category-pill ${isSelected ? 'selected' : ''}`}
                onClick={() => onFilterChange('propertyType', category.value)}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {typeof totalCount === 'number' && (
          <span className="result-count">
            {totalCount} {totalCount === 1 ? 'stay' : 'stays'} found
          </span>
        )}
      </div>
    </section>
  );
}
