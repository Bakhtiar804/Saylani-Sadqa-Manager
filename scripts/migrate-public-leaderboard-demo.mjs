import fs from 'node:fs/promises';
import nextEnv from '@next/env';
import pg from 'pg';

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('sslmode', 'verify-full');
const pool = new pg.Pool({ connectionString: url.toString(), connectionTimeoutMillis: 15000, max: 1 });

try {
  await pool.query(await fs.readFile('database/migrate_public_leaderboard_demo.sql', 'utf8'));
  const { rows: [result] } = await pool.query(`
    SELECT COUNT(*)::int AS partner_count,
      COALESCE(SUM(verified_funds_pkr), 0)::text AS verified_total,
      COALESCE(SUM(donation_box_count), 0)::int AS box_total
    FROM public_leaderboard_demo_metrics
  `);
  if (result.partner_count !== 6 || result.verified_total !== '1832000.00' || result.box_total !== 182) {
    throw new Error('Public leaderboard demo seed verification failed.');
  }
  console.log('Seeded and verified 6 illustrative public leaderboard rows.');
} finally {
  await pool.end();
}
