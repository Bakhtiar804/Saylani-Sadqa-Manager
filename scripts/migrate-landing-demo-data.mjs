import fs from 'node:fs/promises';
import nextEnv from '@next/env';
import pg from 'pg';

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('sslmode', 'verify-full');
const pool = new pg.Pool({ connectionString: url.toString(), connectionTimeoutMillis: 15000, max: 1 });

try {
  await pool.query(await fs.readFile('database/migrate_landing_demo_collection_metrics.sql', 'utf8'));
  const { rows: [result] } = await pool.query(`
    SELECT COUNT(*)::int AS city_count,
      COALESCE(SUM(collection_amount_pkr), 0)::text AS collection_total,
      COALESCE(SUM(boxes_with_collections), 0)::int AS box_total
    FROM landing_demo_collection_metrics
  `);
  if (result.city_count !== 6 || result.collection_total !== '1800000' || result.box_total !== 3300) {
    throw new Error('Landing demo collection seed verification failed.');
  }
  console.log('Seeded and verified 6 illustrative landing-page rows in the demo-only table.');
} finally {
  await pool.end();
}
