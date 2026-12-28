# StaySphere — Full-Stack Airbnb Clone

A complete, production-ready vacation rentals and booking platform built sequentially across 5 modules using **React + Vite + Axios**, **Node.js + Express 5**, **PostgreSQL + Sequelize** (with a zero-config local SQLite dev fallback), **JWT authentication**, and **interactive Leaflet maps**.

---

## Architecture Overview

```text
AIr_Bnb_clone(sapphire-IQ)/
├── render.yaml                  # Render blueprint (Express API + managed PostgreSQL)
├── backend/                     # Node.js / Express REST API
│   ├── .env.example             # Development env template
│   ├── .env.production.example  # Production env template (Render)
│   ├── src/
│   │   ├── app.js               # Helmet, CORS, Morgan, routes, error middleware
│   │   ├── server.js            # DB connect/sync + graceful shutdown
│   │   ├── config/              # Env config, PostgreSQL/SQLite Sequelize setup
│   │   ├── models/              # User, Listing, Booking, Review + associations
│   │   ├── middleware/          # JWT protect/requireRole + errorHandler
│   │   ├── controllers/         # Auth, Listing, Booking (transactional), Review (aggregation)
│   │   ├── routes/              # /api/health, /auth, /listings, /bookings, /reviews
│   │   ├── utils/               # AppError + date/overlap calculation helpers
│   │   └── seed/seedData.js     # 14 global listings, demo accounts, bookings & reviews
│   └── tests/                   # Unit & full E2E integration tests
└── frontend/                    # React 19 + Vite SPA
    ├── vercel.json              # SPA rewrites, immutable asset caching, security headers
    ├── vite.config.js           # Dev proxy + vendor chunk splitting
    ├── .env.example             # Development env template
    ├── .env.production.example  # Production env template (Vercel)
    └── src/
        ├── api/                 # Axios client + listings, bookings, reviews APIs
        ├── context/             # AuthContext (JWT + role switch) & WishlistContext
        ├── components/          # Navbar (mobile drawer), Footer, SearchFilterBar, ListingCard,
        │                        # ListingGrid, BookingWidget, ListingsMap, ReviewSection,
        │                        # ListingFormModal, OptimizedImage, ErrorBoundary
        ├── pages/               # HomePage, ListingDetailPage, BookingsPage,
        │                        # HostDashboardPage, SavedPage (lazy-loaded)
        └── utils/               # Date overlap helpers + Unsplash image optimization
```

---

## 5-Module Features Summary

1. **Backend Foundation:** Normalized `User`, `Listing`, `Booking`, and `Review` Sequelize schemas, RESTful CRUD APIs, bcrypt hashing, JWT auth, and role-based middleware.
2. **Listings & Search UI:** Live Axios integration, responsive 4→3→2→1 column grid, debounced search, property category tabs, guests/price/availability date filters, sort, pagination, skeleton loaders, empty/error states.
3. **Booking Flow End-to-End:** `react-day-picker` calendar synced with live `GET /api/bookings/availability/:listingId`, disabled occupied nights, same-day checkout/check-in support, backend transactional writes (`LOCK.UPDATE` on PostgreSQL / `IMMEDIATE` on SQLite), `409 Conflict` overlap protection, confirmation card, and **My Trips** (`/bookings`).
4. **Maps, Reviews & Host Dashboard:** Interactive Leaflet discovery maps (**Grid / Split / Map** views + detail location pin), completed-stay guest reviews with live aggregated ratings & Edit/Delete controls, role-switching (`guest` ↔ `host`), and **Host Dashboard** (`/host`) with listing CRUD & guest booking status management.
5. **Deployment & Polish:** Route-level `React.lazy` code splitting, Vite vendor chunking, `<OptimizedImage>` responsive `srcSet`/lazy-loading, persistent **Saved Wishlist** (`/saved`), responsive mobile slide-down menu, global footer, `ErrorBoundary`, and Render + Vercel deployment configs.

---

## Local Development Setup

### Prerequisites
- **Node.js v18+** (uses built-in `node:sqlite` for zero-setup local dev when `DB_DIALECT=sqlite`)
- **PostgreSQL** (for production or if `DB_DIALECT=postgres`)

### 1. Start the Backend API
```powershell
cd backend
npm.cmd install
npm.cmd run seed     # Seeds 14 global listings, demo users, bookings & reviews
npm.cmd test         # Runs unit + full E2E integration tests
npm.cmd run dev      # Starts API on http://localhost:5000
```

### 2. Start the React Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev      # Starts Vite on http://localhost:5173 (proxies /api -> :5000)
```

### Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Host** | `host@airbnbclone.dev` | `Password123!` |
| **Guest** | `guest@airbnbclone.dev` | `Password123!` |

---

## Key API Endpoints

| Resource | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/role` |
| **Listings** | `GET /api/listings`, `GET /api/listings/host/mine`, `GET /api/listings/:id`, `POST /api/listings`, `PATCH /api/listings/:id`, `DELETE /api/listings/:id` |
| **Bookings** | `GET /api/bookings/availability/:listingId`, `GET /api/bookings?scope=guest\|host`, `POST /api/bookings`, `PATCH /api/bookings/:id`, `DELETE /api/bookings/:id` |
| **Reviews** | `GET /api/listings/:listingId/reviews`, `POST /api/reviews`, `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id` |

---

## Deploying to Production (Render + Vercel)

### 1. Deploy Backend + PostgreSQL on Render
1. Push this repository to GitHub.
2. In Render Dashboard → **New** → **Blueprint**, select your repo (reads [`render.yaml`](render.yaml)).
3. Once deployed, note your backend URL (e.g., `https://staysphere-api.onrender.com`).
4. Verify `https://staysphere-api.onrender.com/api/health` returns `200 OK`.
5. Optionally run `npm run seed` in the Render Shell to populate the initial 14 listings.

### 2. Deploy Frontend on Vercel
1. In Vercel Dashboard → **Add New Project**, import the same repo.
2. Set **Root Directory** to `frontend` (automatically picks up [`frontend/vercel.json`](frontend/vercel.json)).
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://staysphere-api.onrender.com/api`
   - *(Optional)* `VITE_MAPS_API_KEY` & `VITE_MAPS_TILE_URL` if using a custom tile provider instead of default OpenStreetMap.
4. Deploy and copy your Vercel URL (e.g., `https://staysphere.vercel.app`).
5. Back in Render → **Environment**, update `CLIENT_URL` to your exact Vercel URL (no trailing slash) and redeploy.
