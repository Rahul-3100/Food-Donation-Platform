-- ============================================================
-- Food Donation Platform — Database Schema
-- Run this once against your Supabase PostgreSQL instance
-- ============================================================

-- Enable PostGIS extension for geospatial queries (optional but nice)
-- CREATE EXTENSION IF NOT EXISTS postgis;

-- -------------------------
-- USERS
-- -------------------------
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role        VARCHAR(20) NOT NULL CHECK (role IN ('donor', 'ngo')),
  name        VARCHAR(255) NOT NULL,
  phone       VARCHAR(20),
  address     TEXT,
  city        VARCHAR(100),
  lat         DECIMAL(10, 8),
  lng         DECIMAL(11, 8),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------
-- DONATIONS
-- -------------------------
CREATE TABLE IF NOT EXISTS donations (
  id              SERIAL PRIMARY KEY,
  donor_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  quantity        VARCHAR(100) NOT NULL,
  food_type       VARCHAR(20) NOT NULL CHECK (food_type IN ('cooked', 'packaged', 'raw')),
  status          VARCHAR(20) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'accepted', 'fulfilled', 'expired')),
  expires_at      TIMESTAMPTZ NOT NULL,
  pickup_address  TEXT NOT NULL,
  lat             DECIMAL(10, 8),
  lng             DECIMAL(11, 8),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------
-- CLAIMS
-- -------------------------
CREATE TABLE IF NOT EXISTS claims (
  id            SERIAL PRIMARY KEY,
  donation_id   INTEGER NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
  ngo_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'confirmed', 'completed')),
  message       TEXT,
  claimed_at    TIMESTAMPTZ DEFAULT NOW(),
  completed_at  TIMESTAMPTZ,
  UNIQUE (donation_id, ngo_id)
);

-- -------------------------
-- NOTIFICATIONS
-- -------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  type        VARCHAR(50) NOT NULL,   -- e.g. 'claim_received', 'donation_fulfilled'
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------
-- INDEXES (performance)
-- -------------------------
CREATE INDEX IF NOT EXISTS idx_donations_donor_id   ON donations(donor_id);
CREATE INDEX IF NOT EXISTS idx_donations_status      ON donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_expires_at  ON donations(expires_at);
CREATE INDEX IF NOT EXISTS idx_claims_donation_id    ON claims(donation_id);
CREATE INDEX IF NOT EXISTS idx_claims_ngo_id         ON claims(ngo_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
