import { useState } from 'react';
import { X } from 'lucide-react';
import './ListingFormModal.css';

const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'cabin', 'loft', 'studio'];

function buildInitialState(listing) {
  return {
    title: listing?.title || '',
    description: listing?.description || '',
    propertyType: listing?.propertyType || 'apartment',
    address: listing?.address || '',
    city: listing?.city || '',
    country: listing?.country || '',
    latitude: listing?.latitude ?? '',
    longitude: listing?.longitude ?? '',
    pricePerNight: listing?.pricePerNight ?? '',
    maxGuests: listing?.maxGuests ?? 2,
    bedrooms: listing?.bedrooms ?? 1,
    bathrooms: listing?.bathrooms ?? 1,
    amenitiesText: Array.isArray(listing?.amenities) ? listing.amenities.join(', ') : 'Wi-Fi, Kitchen',
    imagesText: Array.isArray(listing?.images) ? listing.images.join('\n') : '',
    isActive: listing?.isActive ?? true,
  };
}

export default function ListingFormModal({ listing = null, onClose, onSave }) {
  const isEditing = Boolean(listing);
  const [form, setForm] = useState(() => buildInitialState(listing));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      propertyType: form.propertyType,
      address: form.address.trim(),
      city: form.city.trim(),
      country: form.country.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      pricePerNight: Number(form.pricePerNight),
      maxGuests: Number(form.maxGuests),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      amenities: form.amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      images: form.imagesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isActive: Boolean(form.isActive),
    };

    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save listing');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={isEditing ? 'Edit listing' : 'Create listing'}>
      <div className="modal-card listing-form-modal">
        <div className="modal-header">
          <h2>{isEditing ? 'Edit listing' : 'Create new listing'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form className="listing-form" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <label className="field span-2">
              <span>Listing title</span>
              <input
                required
                minLength={5}
                maxLength={140}
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Sunlit Coastal Loft near the Harbor"
              />
            </label>

            <label className="field span-2">
              <span>Description</span>
              <textarea
                required
                minLength={10}
                rows={3}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the space, highlights, and neighborhood..."
              />
            </label>

            <label className="field">
              <span>Property type</span>
              <select
                value={form.propertyType}
                onChange={(e) => updateField('propertyType', e.target.value)}
              >
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Price per night ($)</span>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={form.pricePerNight}
                onChange={(e) => updateField('pricePerNight', e.target.value)}
                placeholder="185"
              />
            </label>

            <label className="field span-2">
              <span>Street address</span>
              <input
                required
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="412 Mercer Street"
              />
            </label>

            <label className="field">
              <span>City</span>
              <input
                required
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Seattle"
              />
            </label>

            <label className="field">
              <span>Country</span>
              <input
                required
                value={form.country}
                onChange={(e) => updateField('country', e.target.value)}
                placeholder="United States"
              />
            </label>

            <label className="field">
              <span>Latitude</span>
              <input
                type="number"
                required
                min="-90"
                max="90"
                step="any"
                value={form.latitude}
                onChange={(e) => updateField('latitude', e.target.value)}
                placeholder="47.6245"
              />
            </label>

            <label className="field">
              <span>Longitude</span>
              <input
                type="number"
                required
                min="-180"
                max="180"
                step="any"
                value={form.longitude}
                onChange={(e) => updateField('longitude', e.target.value)}
                placeholder="-122.3493"
              />
            </label>

            <label className="field">
              <span>Max guests</span>
              <input
                type="number"
                required
                min="1"
                value={form.maxGuests}
                onChange={(e) => updateField('maxGuests', e.target.value)}
              />
            </label>

            <label className="field">
              <span>Bedrooms</span>
              <input
                type="number"
                required
                min="0"
                value={form.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
              />
            </label>

            <label className="field">
              <span>Bathrooms</span>
              <input
                type="number"
                required
                min="0.5"
                step="0.5"
                value={form.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
              />
            </label>

            <label className="field checkbox-field">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => updateField('isActive', e.target.checked)}
              />
              <span>Active (visible in search)</span>
            </label>

            <label className="field span-2">
              <span>Amenities (comma-separated)</span>
              <input
                value={form.amenitiesText}
                onChange={(e) => updateField('amenitiesText', e.target.value)}
                placeholder="Wi-Fi, Kitchen, Washer, Workspace"
              />
            </label>

            <label className="field span-2">
              <span>Image URLs (one per line)</span>
              <textarea
                rows={3}
                value={form.imagesText}
                onChange={(e) => updateField('imagesText', e.target.value)}
                placeholder="https://images.unsplash.com/..."
              />
            </label>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="listing-form-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
