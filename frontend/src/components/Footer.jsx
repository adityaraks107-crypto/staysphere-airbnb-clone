import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand-col">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Compass size={19} strokeWidth={2.4} />
            </span>
            <span className="brand-name">StaySphere</span>
          </Link>
          <p>
            Full-stack vacation rental and booking platform built with React, Node.js/Express,
            PostgreSQL/Sequelize, JWT authentication, and interactive Leaflet maps.
          </p>
        </div>

        <div className="footer-col">
          <h4>Discover</h4>
          <Link to="/">Explore Stays</Link>
          <Link to="/saved">Saved Wishlist</Link>
          <Link to="/bookings">My Trips</Link>
        </div>

        <div className="footer-col">
          <h4>Hosting</h4>
          <Link to="/host">Host Dashboard</Link>
          <a href="/api/health" target="_blank" rel="noreferrer">
            API Health Status
          </a>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} StaySphere · Full-Stack Capstone</span>
        <span>Render API + Vercel Frontend Ready</span>
      </div>
    </footer>
  );
}
