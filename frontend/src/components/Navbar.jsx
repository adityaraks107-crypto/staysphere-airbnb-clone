import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Heart, LogOut, Menu, UserCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import './Navbar.css';

export default function Navbar({ onOpenAuth }) {
  const { user, logout } = useAuth();
  const { savedCount } = useWishlist();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMenu = () => setMobileOpen(false);
  const hostLinkLabel =
    user && (user.role === 'host' || user.role === 'admin') ? 'Host Dashboard' : 'Become a Host';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="StaySphere Home" onClick={closeMenu}>
          <span className="brand-mark">
            <Compass size={22} strokeWidth={2.4} />
          </span>
          <span className="brand-name">StaySphere</span>
        </Link>

        <nav className="nav-actions desktop-nav" aria-label="User navigation">
          <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
            Explore Stays
          </Link>
          <Link to="/saved" className={`nav-link nav-saved-link ${pathname === '/saved' ? 'active' : ''}`}>
            <Heart size={15} fill={savedCount > 0 ? 'currentColor' : 'none'} />
            Saved
            {savedCount > 0 && <span className="nav-count-badge">{savedCount}</span>}
          </Link>
          {user && (
            <Link to="/bookings" className={`nav-link ${pathname === '/bookings' ? 'active' : ''}`}>
              My Trips
            </Link>
          )}
          {user && (
            <Link to="/host" className={`nav-link ${pathname === '/host' ? 'active' : ''}`}>
              {hostLinkLabel}
            </Link>
          )}

          {user ? (
            <div className="user-pill">
              <UserCircle2 size={18} />
              <span className="user-name">{user.name}</span>
              <span className="role-badge">{user.role}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onOpenAuth('login')}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth('register')}
              >
                Sign up
              </button>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          <Link to="/" className="mobile-link" onClick={closeMenu}>
            Explore Stays
          </Link>
          <Link to="/saved" className="mobile-link" onClick={closeMenu}>
            <span>Saved Stays</span>
            {savedCount > 0 && <span className="nav-count-badge">{savedCount}</span>}
          </Link>
          {user && (
            <>
              <Link to="/bookings" className="mobile-link" onClick={closeMenu}>
                My Trips
              </Link>
              <Link to="/host" className="mobile-link" onClick={closeMenu}>
                {hostLinkLabel}
              </Link>
            </>
          )}
          <div className="mobile-drawer-divider" />
          {user ? (
            <div className="mobile-user-row">
              <div>
                <strong>{user.name}</strong>
                <span className="role-badge" style={{ marginLeft: 8 }}>{user.role}</span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  logout();
                  closeMenu();
                }}
              >
                <LogOut size={15} /> Log out
              </button>
            </div>
          ) : (
            <div className="mobile-auth-row">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  closeMenu();
                  onOpenAuth('login');
                }}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  closeMenu();
                  onOpenAuth('register');
                }}
              >
                Sign up
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
