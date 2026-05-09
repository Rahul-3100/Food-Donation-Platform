const express = require('express');
const pool    = require('../db/pool');
const { authenticate, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// ── POST /api/claims — NGO claims a donation ─────────────────
router.post('/', authenticate, requireRole('ngo'), async (req, res) => {
  const { donation_id, message } = req.body;

  if (!donation_id) {
    return res.status(400).json({ error: 'donation_id is required' });
  }

  try {
    // Verify donation is still active
    const donationResult = await pool.query(
      'SELECT id, status, donor_id, title FROM donations WHERE id = $1',
      [donation_id]
    );

    if (donationResult.rows.length === 0)
      return res.status(404).json({ error: 'Donation not found' });

    const donation = donationResult.rows[0];

    if (donation.status !== 'active')
      return res.status(400).json({ error: `Donation is not active (status: ${donation.status})` });

    // Check duplicate claim
    const dupCheck = await pool.query(
      'SELECT id FROM claims WHERE donation_id = $1 AND ngo_id = $2',
      [donation_id, req.user.id]
    );
    if (dupCheck.rows.length > 0)
      return res.status(409).json({ error: 'You have already claimed this donation' });

    // Insert claim
    const claimResult = await pool.query(
      `INSERT INTO claims (donation_id, ngo_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [donation_id, req.user.id, message || null]
    );

    // Update donation status to 'accepted'
    await pool.query(
      "UPDATE donations SET status = 'accepted', updated_at = NOW() WHERE id = $1",
      [donation_id]
    );

    // Notify the donor
    const ngoResult = await pool.query('SELECT name FROM users WHERE id = $1', [req.user.id]);
    const ngoName   = ngoResult.rows[0]?.name || 'An NGO';

    await pool.query(
      `INSERT INTO notifications (user_id, message, type)
       VALUES ($1, $2, 'claim_received')`,
      [donation.donor_id, `${ngoName} has claimed your donation "${donation.title}".`]
    );

    res.status(201).json(claimResult.rows[0]);
  } catch (err) {
    console.error('Claim error:', err);
    res.status(500).json({ error: 'Failed to claim donation' });
  }
});

// ── GET /api/claims/my — NGO's own claims ────────────────────
router.get('/my', authenticate, requireRole('ngo'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*,
              d.title          AS donation_title,
              d.food_type,
              d.quantity,
              d.pickup_address,
              d.expires_at,
              d.status         AS donation_status,
              u.name           AS donor_name,
              u.phone          AS donor_phone
       FROM   claims c
       JOIN   donations d ON d.id = c.donation_id
       JOIN   users     u ON u.id = d.donor_id
       WHERE  c.ngo_id = $1
       ORDER  BY c.claimed_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('My claims error:', err);
    res.status(500).json({ error: 'Failed to fetch your claims' });
  }
});

// ── PATCH /api/claims/:id/confirm — donor confirms a pending claim
router.patch('/:id/confirm', authenticate, requireRole('donor'), async (req, res) => {
  try {
    const claim = await pool.query(
      `SELECT c.*, d.donor_id, d.title FROM claims c
       JOIN donations d ON d.id = c.donation_id
       WHERE c.id = $1`,
      [req.params.id]
    );
    if (claim.rows.length === 0) return res.status(404).json({ error: 'Claim not found' });
    if (claim.rows[0].donor_id !== req.user.id)
      return res.status(403).json({ error: 'Not your donation' });

    await pool.query(
      "UPDATE claims SET status = 'confirmed' WHERE id = $1",
      [req.params.id]
    );

    // Notify NGO
    await pool.query(
      `INSERT INTO notifications (user_id, message, type)
       VALUES ($1, $2, 'claim_confirmed')`,
      [claim.rows[0].ngo_id, `Your claim for "${claim.rows[0].title}" has been confirmed! Please proceed with pickup.`]
    );

    res.json({ message: 'Claim confirmed' });
  } catch (err) {
    console.error('Confirm claim error:', err);
    res.status(500).json({ error: 'Failed to confirm claim' });
  }
});

module.exports = router;
