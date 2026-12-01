BEGIN;

CREATE TABLE IF NOT EXISTS landing_demo_collection_metrics (
  city_name VARCHAR(100) PRIMARY KEY,
  collection_amount_pkr NUMERIC(14, 0) NOT NULL CHECK (collection_amount_pkr >= 0),
  boxes_with_collections INTEGER NOT NULL CHECK (boxes_with_collections >= 0),
  display_order SMALLINT NOT NULL CHECK (display_order > 0),
  reporting_period VARCHAR(24) NOT NULL DEFAULT 'Monthly',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO landing_demo_collection_metrics
  (city_name, collection_amount_pkr, boxes_with_collections, display_order, reporting_period)
VALUES
  ('Karachi', 480000, 800, 1, 'Monthly'),
  ('Faisalabad', 420000, 700, 2, 'Monthly'),
  ('Lahore', 310000, 620, 3, 'Monthly'),
  ('Hyderabad', 265000, 530, 4, 'Monthly'),
  ('Islamabad', 185000, 370, 5, 'Monthly'),
  ('Multan', 140000, 280, 6, 'Monthly')
ON CONFLICT (city_name) DO UPDATE SET
  collection_amount_pkr = EXCLUDED.collection_amount_pkr,
  boxes_with_collections = EXCLUDED.boxes_with_collections,
  display_order = EXCLUDED.display_order,
  reporting_period = EXCLUDED.reporting_period,
  updated_at = CURRENT_TIMESTAMP;

COMMIT;
