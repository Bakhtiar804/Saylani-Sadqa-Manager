import "server-only";

import { connection } from "next/server";
import { getDatabasePool } from "@/lib/db";

export type LandingCollectionCity = { city: string; amount: number; boxes: number };

export async function getLandingCollectionSnapshot(): Promise<{
  month: string;
  cities: LandingCollectionCity[];
  available: boolean;
}> {
  await connection();
  const month = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Karachi",
  }).format(new Date());

  try {
    const result = await getDatabasePool().query<{
      month_label: string;
      city_name: string;
      collection_amount_pkr: string;
      boxes_with_collections: number;
    }>(`
      SELECT TO_CHAR(DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi'), 'FMMonth YYYY') AS month_label,
        city.city_name,
        SUM(collection.collection_amount_pkr)::text AS collection_amount_pkr,
        COUNT(DISTINCT collection.box_id)::int AS boxes_with_collections
      FROM collections collection
      JOIN cities city ON city.city_id = collection.city_id
      JOIN donation_boxes box ON box.box_id = collection.box_id AND box.city_id = collection.city_id
      WHERE collection.collection_status = 'Verified'
        AND collection.is_demo_record = FALSE
        AND box.is_demo_record = FALSE
        AND collection.collection_date >= DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::date
        AND collection.collection_date < (DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi') + INTERVAL '1 month')::date
      GROUP BY city.city_id, city.city_name
      ORDER BY SUM(collection.collection_amount_pkr) DESC, city.city_name
    `);

    return {
      month: result.rows[0]?.month_label.trim() || month,
      cities: result.rows.map((row) => ({
        city: row.city_name,
        amount: Number(row.collection_amount_pkr),
        boxes: row.boxes_with_collections,
      })),
      available: true,
    };
  } catch {
    // Keep the landing page available without showing demo figures during an outage.
    return { month, cities: [], available: false };
  }
}
