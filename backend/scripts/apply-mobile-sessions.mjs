import fs from "node:fs/promises";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL missing");

const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("sslmode", "verify-full");

const pool = new pg.Pool({
  connectionString: url.toString(),
  connectionTimeoutMillis: 15000
});

const client = await pool.connect();

try {
  await client.query("BEGIN");

  const check = await client.query(
    "SELECT to_regclass('public.team_members') AS team_members"
  );

  if (!check.rows[0].team_members) {
    throw new Error("team_members table missing");
  }

  const sql = await fs.readFile("database/migrate_mobile_sessions.sql", "utf8");
  await client.query(sql);

  const verify = await client.query(
    "SELECT to_regclass('public.mobile_sessions') AS mobile_sessions"
  );

  if (!verify.rows[0].mobile_sessions) {
    throw new Error("mobile_sessions verification failed");
  }

  await client.query("COMMIT");
  console.log("SUCCESS: mobile_sessions migration applied.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
