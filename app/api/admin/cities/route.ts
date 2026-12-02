import { revalidateTag } from "next/cache";
import { withApiErrors } from "@/lib/api-errors";
import { getDatabasePool } from "@/lib/db";
import { DASHBOARD_DATA_CACHE_TAG } from "@/lib/dashboard-data";
import { hasValidRequestOrigin } from "@/lib/operations-auth";
import { isCurrentLoginSession } from "@/lib/admin-accounts";
import { SESSION_COOKIE_NAME, verifyUserSession } from "@/lib/session";
import { cookies } from "next/headers";

async function handlePOST(request: Request) {
  const cookieStore = await cookies();
  const session = verifyUserSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session || !await isCurrentLoginSession(session) || session.role !== "super_admin") {
    return Response.json({ error: "Super Admin access is required." }, { status: 403 });
  }
  if (!hasValidRequestOrigin(request)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Enter valid city details." }, { status: 400 });
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return Response.json({ error: "Enter valid city details." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const cityName = typeof body.cityName === "string" ? body.cityName.trim() : "";
  const province = typeof body.province === "string" ? body.province.trim() : "";
  if (cityName.length < 2 || cityName.length > 100) {
    return Response.json({ error: "City name must be between 2 and 100 characters." }, { status: 400 });
  }
  if (province.length < 2 || province.length > 100) {
    return Response.json({ error: "Province or territory must be between 2 and 100 characters." }, { status: 400 });
  }

  const client = await getDatabasePool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(74192031)");
    const duplicate = await client.query(
      "SELECT 1 FROM cities WHERE LOWER(BTRIM(city_name)) = LOWER($1) LIMIT 1",
      [cityName],
    );
    if (duplicate.rowCount) {
      await client.query("ROLLBACK");
      return Response.json({ error: "A city with this name already exists." }, { status: 409 });
    }

    const idResult = await client.query<{ next_id: string }>(`
      SELECT (COALESCE(MAX(SUBSTRING(city_id FROM 2)::bigint), 0) + 1)::text AS next_id
      FROM cities
      WHERE city_id ~ '^C[0-9]+$'
    `);
    const nextId = Number(idResult.rows[0]?.next_id);
    if (!Number.isSafeInteger(nextId) || nextId < 1 || nextId > 999999999999999) {
      throw new Error("Could not generate a city ID.");
    }
    const cityId = `C${String(nextId).padStart(3, "0")}`;
    const result = await client.query<{ city_id: string; city_name: string; province: string }>(
      "INSERT INTO cities (city_id, city_name, province) VALUES ($1, $2, $3) RETURNING city_id, city_name, province",
      [cityId, cityName, province],
    );
    await client.query("COMMIT");
    revalidateTag(DASHBOARD_DATA_CACHE_TAG, { expire: 0 });
    return Response.json({ city: result.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await client.query("ROLLBACK");
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return Response.json({ error: "A city with this name or ID already exists." }, { status: 409 });
    }
    console.error("Could not create city.", error);
    return Response.json({ error: "Could not create the city right now." }, { status: 503 });
  } finally {
    client.release();
  }
}

export const POST = withApiErrors(handlePOST);
