import fs from 'node:fs/promises';
import nextEnv from '@next/env';
import pg from 'pg';

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('sslmode', 'verify-full');
const pool = new pg.Pool({ connectionString: url.toString(), connectionTimeoutMillis: 15000, max: 1 });

try {
  await pool.query(await fs.readFile('database/migrate_rider_single_type.sql', 'utf8'));
  const { rows: [result] } = await pool.query(`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'riders' AND column_name = 'officer_type'
    ) AS officer_type_exists
  `);
  if (result.officer_type_exists) throw new Error('Rider type column still exists after migration.');
  console.log('Removed the rider type field; all field officers now use the single Rider role.');
} finally {
  await pool.end();
}
