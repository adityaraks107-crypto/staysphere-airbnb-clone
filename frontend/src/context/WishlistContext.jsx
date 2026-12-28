import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'staysphere_saved_ids';
const WishlistContext = createContext(null);

function loadInitialIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const [savedIds, setSavedIds] = useState(loadInitialIds);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [savedIds]);

  function toggleSaved(listingId) {
    setSavedIds((prev) =>
      prev.includes(listingId)
        ? prev.filter((id) => id !== listingId)
        : [...prev, listingId]
    );
  }

  function isSaved(listingId) {
    return savedIds.includes(listingId);
  }

  return (
    <WishlistContext.Provider
      value={{ savedIds, savedCount: savedIds.length, toggleSaved, isSaved }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used inside WishlistProvider');
  }
  return context;
}
