import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './ListingsMap.css';

const DEFAULT_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';
const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTileConfig() {
  const customUrl = import.meta.env.VITE_MAPS_TILE_URL;
  const apiKey = import.meta.env.VITE_MAPS_API_KEY;
  if (customUrl) {
    return {
      url: apiKey && customUrl.includes('{apiKey}') ? customUrl.replace('{apiKey}', apiKey) : customUrl,
      attribution: import.meta.env.VITE_MAPS_ATTRIBUTION || DEFAULT_ATTRIBUTION,
    };
  }
  return { url: DEFAULT_TILE_URL, attribution: DEFAULT_ATTRIBUTION };
}

export default function ListingsMap({
  listings = [],
  singleListing = false,
  selectedId = null,
  height = 460,
  onSelectListing,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const navigate = useNavigate();

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [28.0, 0.0],
      zoom: 2,
      scrollWheelZoom: !singleListing,
    });

    const tile = getTileConfig();
    L.tileLayer(tile.url, {
      attribution: tile.attribution,
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    // Handle popup "View stay" navigation via event delegation
    const containerEl = containerRef.current;
    const handlePopupClick = (event) => {
      const linkBtn = event.target.closest('[data-listing-link]');
      if (linkBtn) {
        event.preventDefault();
        navigate(`/listings/${linkBtn.dataset.listingLink}`);
      }
    };
    containerEl.addEventListener('click', handlePopupClick);

    return () => {
      containerEl.removeEventListener('click', handlePopupClick);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [navigate, singleListing]);

  // Update markers whenever listings or selection change
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validListings = listings.filter((item) => {
      const lat = Number(item?.latitude);
      const lng = Number(item?.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng);
    });

    if (validListings.length === 0) {
      map.setView([25, 0], 2);
      return;
    }

    const bounds = [];

    for (const item of validListings) {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      const isSelected = selectedId === item.id;
      const priceLabel = `$${Math.round(Number(item.pricePerNight || 0)).toLocaleString()}`;

      const icon = L.divIcon({
        className: 'price-pin-wrapper',
        html: `<div class="price-pin ${isSelected ? 'selected' : ''}">${singleListing ? '★ ' : ''}${escapeHtml(priceLabel)}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 14],
      });

      const marker = L.marker([lat, lng], { icon, zIndexOffset: isSelected ? 1000 : 0 });

      const cover =
        Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : FALLBACK_IMAGE;
      const hasReviews = Number(item.reviewCount) > 0;
      const ratingText = hasReviews ? `★ ${Number(item.averageRating).toFixed(2)}` : 'New';

      if (singleListing) {
        marker.bindPopup(
          `<div class="map-popup-simple">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.address)}, ${escapeHtml(item.city)}</span>
          </div>`,
          { closeButton: false, offset: [0, -10] }
        );
      } else {
        marker.bindPopup(
          `<div class="map-popup-card">
            <img src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" onerror="this.src='${FALLBACK_IMAGE}'" />
            <div class="map-popup-body">
              <div class="map-popup-row">
                <strong>${escapeHtml(item.city)}, ${escapeHtml(item.country)}</strong>
                <span>${escapeHtml(ratingText)}</span>
              </div>
              <p>${escapeHtml(item.title)}</p>
              <div class="map-popup-footer">
                <span class="map-popup-price"><strong>${escapeHtml(priceLabel)}</strong> / night</span>
                <button type="button" class="map-popup-link" data-listing-link="${escapeHtml(item.id)}">View stay →</button>
              </div>
            </div>
          </div>`,
          { maxWidth: 250, offset: [0, -12] }
        );
      }

      if (onSelectListing) {
        marker.on('click', () => onSelectListing(item.id));
      }

      marker.addTo(layer);
      bounds.push([lat, lng]);
    }

    if (singleListing || bounds.length === 1) {
      map.setView(bounds[0], singleListing ? 13 : 10, { animate: false });
    } else {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12, animate: false });
    }

    // Ensure proper tile rendering inside toggled containers
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 80);
    return () => clearTimeout(timer);
  }, [listings, selectedId, singleListing, onSelectListing]);

  return (
    <div className="listings-map-shell" style={{ height }}>
      <div ref={containerRef} className="listings-map-canvas" aria-label="Interactive listings map" />
    </div>
  );
}
