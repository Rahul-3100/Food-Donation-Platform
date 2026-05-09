# 🍱 FoodShare — Food Donation Platform

A full-stack web application connecting food donors (hostels, restaurants) with NGOs to reduce food waste.

---

## 🏗 Architecture

```
┌─────────────────┐        REST API (JWT)       ┌─────────────────────┐
│   React + Vite  │ ◄─────────────────────────► │  Express + Node.js  │
│   Tailwind CSS  │                             │  node-cron job      │
│   Leaflet.js    │                             └────────┬────────────┘
└─────────────────┘                                      │ pg (Pool)
                                                         ▼
                                               ┌──────────────────────┐
                                               │  PostgreSQL (Supabase)│
                                               │  4 tables, indexed   │
                                               └──────────────────────┘
```

## 🗃 Database Schema

| Table | Purpose |
|---|---|
| `users` | Donors & NGOs — role-based auth |
| `donations` | Food listings with geo-coordinates |
| `claims` | NGO ↔ Donation many-to-one link |
| `notifications` | Event-driven messages, polling-based |

## ✨ Features

### Auth
- Register as **Donor** (hostel/restaurant) or **NGO**
- JWT stored in `localStorage`, auto-attached via Axios interceptor
- Protected routes based on role

### Donor Side
- Post a donation (title, food type, quantity, geo-location, expiry)
- Dashboard shows all donations with their claim status
- Mark as **Fulfilled** once NGO picks up

### NGO Side
- Browse active donations with food-type filter
- **Map view** — Leaflet map with color-coded pins (cooked=red, packaged=blue, raw=green)
- Distance filter using **Haversine formula** in SQL
- Claim a donation with an optional message
- Track all claims and their statuses

### Background Job (Depth Feature)
- `node-cron` runs **every hour**
- Bulk-updates expired donations (`expires_at < NOW()`) → status `expired`
- Notifies donors and pending NGO claimants
- Runs in a database transaction — atomic, safe
- Analogous to a **scheduled ETL pipeline** in Data Engineering

### Notifications
- Triggered on: claim received, claim confirmed, donation fulfilled, donation expired
- 30-second polling from Navbar (no WebSocket complexity)
- Unread badge counter on the bell icon

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd food-donation-platform

# Install server deps
cd server && npm install

# Install client deps
cd ../client && npm install
```

### 2. Database

1. Open your Supabase project → **SQL Editor**
2. Paste and run `server/db/schema.sql`

### 3. Environment Variables

```bash
# server/.env
cp server/.env.example server/.env
# Fill in DATABASE_URL and JWT_SECRET
```

Get your `DATABASE_URL` from Supabase → **Settings → Database → Connection string → URI**

### 4. Run

```bash
# Terminal 1 — backend
cd server && npm run dev

# Terminal 2 — frontend
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 📦 Deployment

| Service | What |
|---|---|
| [Render](https://render.com) | Backend (`server/`) — free web service |
| [Vercel](https://vercel.com) | Frontend (`client/`) — free hobby plan |

### Deploy Backend (Render)
1. New → Web Service → connect repo
2. Root directory: `server`
3. Build: `npm install` · Start: `node index.js`
4. Add env vars: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL=<your-vercel-url>`

### Deploy Frontend (Vercel)
1. Import project → root directory: `client`
2. Framework: Vite
3. Add env var: update `vite.config.js` proxy target or set `VITE_API_URL` if not using proxy

---

## 🔑 Key Tech Decisions

| Decision | Rationale |
|---|---|
| **Haversine in SQL** | Avoids pulling all rows to JS, scales well |
| **node-cron** | Simple scheduled pipeline, no extra infra |
| **Polling (not WebSockets)** | Simpler, sufficient for this use case |
| **Supabase PostgreSQL** | Free, managed, familiar |
| **Leaflet (not Google Maps)** | No API key, no billing surprises |

---

## 📁 Project Structure

```
food-donation-platform/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── pages/           # Login, Register, DonorDashboard, PostDonation,
│       │                    # NgoDashboard, MapView, Notifications
│       ├── components/      # Navbar, DonationCard, MapPin, StatusBadge
│       ├── context/         # AuthContext (JWT state)
│       └── api/             # Axios instance with interceptors
│
└── server/                  # Express backend
    ├── routes/              # auth, donations, claims, notifications
    ├── middleware/          # authMiddleware (JWT verify + role guard)
    ├── jobs/                # expireDonations.js (cron job)
    ├── db/                  # pool.js + schema.sql
    └── index.js
```
