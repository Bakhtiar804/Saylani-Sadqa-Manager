import "server-only";

import { getDatabasePool } from "@/lib/db";

export type LandingDemoCollection = { city: string; amount: number; boxes: number };

export async function getLandingDemoCollections(): Promise<LandingDemoCollection[]> {
  try {
    const result = await getDatabasePool().query<{
      city_name: string;
      collection_amount_pkr: string;
      boxes_with_collections: number;
    }>(`
      SELECT city_name, collection_amount_pkr::text, boxes_with_collections
      FROM landing_demo_collection_metrics
      ORDER BY display_order, city_name
    `);
    return result.rows.map((row) => ({
      city: row.city_name,
      amount: Number(row.collection_amount_pkr),
      boxes: row.boxes_with_collections,
    }));
  } catch {
    // Keep the public landing page available when the database is temporarily offline.
    return [];
  }
}
