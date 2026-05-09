const express = require('express');
const pool    = require('../db/pool');
const { authenticate, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// ── GET /api/donations  — list active donations (NGO browse) ──
router.get('/', authenticate, async (req, res) => {
  const { food_type, max_distance, lat, lng, limit = 50, offset = 0 } = req.query;

  try {
    let query;
    let params;

    // Haversine-based distance filter when lat/lng are provided
    if (lat && lng && max_distance) {
      query = `
        SELECT d.*,
               u.name  AS donor_name,
               u.phone AS donor_phone,
               -- Haversine formula returns distance in km
               (6371 * acos(
                 LEAST(1, cos(radians($1)) * cos(radians(d.lat))
                 * cos(radians(d.lng) - radians($2))
                 + sin(radians($1)) * sin(radians(d.lat)))
               )) AS distance_km
        FROM   donations d
        JOIN   users u ON u.id = d.donor_id
        WHERE  d.status = 'active'
          AND  d.lat IS NOT NULL
          ${food_type ? "AND d.food_type = $5" : ''}
        HAVING (6371 * acos(
                 LEAST(1, cos(radians($1)) * cos(radians(d.lat))
                 * cos(radians(d.lng) - radians($2))
                 + sin(radians($1)) * sin(radians(d.lat)))
               )) <= $3
        ORDER  BY distance_km ASC
        LIMIT  $4
      `;
      params = food_type
        ? [lat, lng, max_distance, limit, food_type]
        : [lat, lng, max_distance, limit];
    } else {
      query = `
        SELECT d.*, u.name AS donor_name, u.phone AS donor_phone
        FROM   donations d
        JOIN   users u ON u.id = d.donor_id
        WHERE  d.status = 'active'
          ${food_type ? "AND d.food_type = $1" : ''}
        ORDER  BY d.created_at DESC
        LIMIT  $${food_type ? 2 : 1}
        OFFSET $${food_type ? 3 : 2}
      `;
      params = food_type ? [food_type, limit, offset] : [limit, offset];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('List donations error:', err);
    res.status(500).json({ error: 'Failed to fetch donations' });
  }
});

// ── GET /api/donations/my — donor's own donations ─────────────
router.get('/my', authenticate, requireRole('donor'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*,
              c.id         AS claim_id,
              c.status     AS claim_status,
              c.message    AS claim_message,
              c.claimed_at,
              u.name       AS ngo_name,
              u.phone      AS ngo_phone
       FROM   donations d
       LEFT JOIN claims c ON c.donation_id = d.id
       LEFT JOIN users  u ON u.id = c.ngo_id
       WHERE  d.donor_id = $1
       ORDER  BY d.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('My donations error:', err);
    res.status(500).json({ error: 'Failed to fetch your donations' });
  }
});

// ── GET /api/donations/:id — single donation ──────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*, u.name AS donor_name, u.phone AS donor_phone, u.email AS donor_email
       FROM   donations d
       JOIN   users u ON u.id = d.donor_id
       WHERE  d.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Donation not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get donation error:', err);
    res.status(500).json({ error: 'Failed to fetch donation' });
  }
});

// ── POST /api/donations — create (donor only) ─────────────────
router.post('/', authenticate, requireRole('donor'), async (req, res) => {
  const { title, description, quantity, food_type, expires_at, pickup_address, lat, lng } = req.body;

  if (!title || !quantity || !food_type || !expires_at || !pickup_address) {
    return res.status(400).json({ error: 'title, quantity, food_type, expires_at, pickup_address are required' });
  }

  if (!['cooked', 'packaged', 'raw'].includes(food_type)) {
    return res.status(400).json({ error: "food_type must be 'cooked', 'packaged', or 'raw'" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO donations
         (donor_id, title, description, quantity, food_type, expires_at, pickup_address, lat, lng)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [req.user.id, title, description || null, quantity, food_type,
       expires_at, pickup_address, lat || null, lng || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create donation error:', err);
    res.status(500).json({ error: 'Failed to create donation' });
  }
});

// ── PATCH /api/donations/:id/fulfill — donor marks fulfilled ──
router.patch('/:id/fulfill', authenticate, requireRole('donor'), async (req, res) => {
  try {
    // Ensure the donation belongs to this donor
    const check = await pool.query(
      'SELECT id, status, donor_id FROM donations WHERE id = $1',
      [req.params.id]
    );
    if (check.rows.length === 0) return res.status(404).json({ error: 'Donation not found' });
    if (check.rows[0].donor_id !== req.user.id)
      return res.status(403).json({ error: 'Not your donation' });
    if (check.rows[0].status === 'expired')
      return res.status(400).json({ error: 'Cannot fulfill an expired donation' });

    // Update donation status
    await pool.query(
      "UPDATE donations SET status = 'fulfilled', updated_at = NOW() WHERE id = $1",
      [req.params.id]
    );

    // Mark the confirmed claim as completed
    const claimResult = await pool.query(
      `UPDATE claims SET status = 'completed', completed_at = NOW()
       WHERE donation_id = $1 AND status = 'confirmed'
       RETURNING ngo_id`,
      [req.params.id]
    );

    // Notify the NGO
    if (claimResult.rows.length > 0) {
      const ngoId = claimResult.rows[0].ngo_id;
      await pool.query(
        `INSERT INTO notifications (user_id, message, type)
         VALUES ($1, $2, 'donation_fulfilled')`,
        [ngoId, `Donation "${check.rows[0].id}" has been marked as fulfilled by the donor. Please complete the pickup.`]
      );
    }

    res.json({ message: 'Donation marked as fulfilled' });
  } catch (err) {
    console.error('Fulfill error:', err);
    res.status(500).json({ error: 'Failed to fulfill donation' });
  }
});

// ── DELETE /api/donations/:id — donor removes their donation ──
router.delete('/:id', authenticate, requireRole('donor'), async (req, res) => {
  try {
    const check = await pool.query('SELECT donor_id FROM donations WHERE id = $1', [req.params.id]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Donation not found' });
    if (check.rows[0].donor_id !== req.user.id)
      return res.status(403).json({ error: 'Not your donation' });

    await pool.query('DELETE FROM donations WHERE id = $1', [req.params.id]);
    res.json({ message: 'Donation deleted' });
  } catch (err) {
    console.error('Delete donation error:', err);
    res.status(500).json({ error: 'Failed to delete donation' });
  }
});

module.exports = router;
