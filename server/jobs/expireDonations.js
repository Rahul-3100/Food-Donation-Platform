const cron = require('node-cron');
const pool = require('../db/pool');

/**
 * Expire Donations Job
 * ─────────────────────────────────────────────────────────────
 * Runs every hour (at minute 0).
 * Finds all donations whose expires_at is in the past and whose
 * status is still 'active' or 'accepted', then flips them to
 * 'expired' and notifies the relevant donor + any pending NGO.
 *
 * This is a scheduled data pipeline — directly analogous to
 * batch ETL jobs used in Data Engineering.
 */
async function expireDonations() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Find candidates
    const expired = await client.query(
      `SELECT id, donor_id, title
       FROM   donations
       WHERE  status IN ('active', 'accepted')
         AND  expires_at < NOW()`
    );

    if (expired.rows.length === 0) {
      await client.query('COMMIT');
      return;
    }

    const ids = expired.rows.map((r) => r.id);
    console.log(`[CRON] Expiring ${ids.length} donation(s):`, ids);

    // 2. Bulk update status → 'expired'
    await client.query(
      `UPDATE donations
       SET    status = 'expired', updated_at = NOW()
       WHERE  id = ANY($1::int[])`,
      [ids]
    );

    // 3. Build notifications
    const notificationValues = [];
    const notificationParams = [];
    let   paramIdx           = 1;

    for (const donation of expired.rows) {
      // Notify donor
      notificationValues.push(`($${paramIdx++}, $${paramIdx++}, 'donation_expired')`);
      notificationParams.push(donation.donor_id, `Your donation "${donation.title}" has expired and has been removed from the active listings.`);

      // Notify any pending NGO claimants
      const pendingClaims = await client.query(
        `SELECT ngo_id FROM claims WHERE donation_id = $1 AND status = 'pending'`,
        [donation.id]
      );
      for (const claim of pendingClaims.rows) {
        notificationValues.push(`($${paramIdx++}, $${paramIdx++}, 'claim_expired')`);
        notificationParams.push(claim.ngo_id, `The donation "${donation.title}" you claimed has expired.`);
      }
    }

    if (notificationValues.length > 0) {
      await client.query(
        `INSERT INTO notifications (user_id, message, type) VALUES ${notificationValues.join(', ')}`,
        notificationParams
      );
    }

    // 4. Cancel pending claims for expired donations
    await client.query(
      `UPDATE claims SET status = 'completed'
       WHERE  donation_id = ANY($1::int[]) AND status = 'pending'`,
      [ids]
    );

    await client.query('COMMIT');
    console.log(`[CRON] ✅ Successfully expired ${ids.length} donation(s) at ${new Date().toISOString()}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[CRON] ❌ Error expiring donations:', err);
  } finally {
    client.release();
  }
}

/**
 * Register all cron jobs.
 * Called once from index.js at startup.
 */
function startCronJobs() {
  // Run at the top of every hour: "0 * * * *"
  cron.schedule('0 * * * *', expireDonations, {
    scheduled: true,
    timezone: 'Asia/Kolkata',  // IST — change as needed
  });

  console.log('[CRON] 🕐 Donation expiry job scheduled (every hour)');

  // Run once on startup to catch any donations that expired while server was down
  expireDonations();
}

module.exports = { startCronJobs, expireDonations };
