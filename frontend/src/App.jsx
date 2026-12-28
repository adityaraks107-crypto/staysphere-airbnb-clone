import { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';

const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage'));
const BookingsPage = lazy(() => import('./pages/BookingsPage'));
const HostDashboardPage = lazy(() => import('./pages/HostDashboardPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));

function RouteLoader() {
  return (
    <div
      className="container"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        minHeight: '50vh',
        color: 'var(--ink-muted)',
        fontWeight: 600,
      }}
    >
      <Loader2 size={20} className="spin" />
      <span>Loading...</span>
    </div>
  );
}

export default function App() {
  const [authModalMode, setAuthModalMode] = useState(null);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <WishlistProvider>
          <BrowserRouter>
            <div className="app-shell">
              <Navbar onOpenAuth={(mode) => setAuthModalMode(mode)} />
              <div className="app-content">
                <Suspense fallback={<RouteLoader />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/saved" element={<SavedPage />} />
                    <Route
                      path="/listings/:id"
                      element={<ListingDetailPage onOpenAuth={(mode) => setAuthModalMode(mode)} />}
                    />
                    <Route
                      path="/bookings"
                      element={<BookingsPage onOpenAuth={(mode) => setAuthModalMode(mode)} />}
                    />
                    <Route
                      path="/host"
                      element={<HostDashboardPage onOpenAuth={(mode) => setAuthModalMode(mode)} />}
                    />
                  </Routes>
                </Suspense>
              </div>
              <Footer />
            </div>
            {authModalMode && (
              <AuthModal initialMode={authModalMode} onClose={() => setAuthModalMode(null)} />
            )}
          </BrowserRouter>
        </WishlistProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
