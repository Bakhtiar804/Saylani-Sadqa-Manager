CREATE TABLE IF NOT EXISTS public_leaderboard_demo_metrics (
  demo_id VARCHAR(40) PRIMARY KEY,
  partner_name VARCHAR(160) NOT NULL,
  city_name VARCHAR(100) NOT NULL,
  verified_funds_pkr NUMERIC(14, 2) NOT NULL CHECK (verified_funds_pkr >= 0),
  donation_box_count INTEGER NOT NULL CHECK (donation_box_count >= 0),
  reporting_period VARCHAR(80) NOT NULL DEFAULT 'Illustrative sample',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO public_leaderboard_demo_metrics
  (demo_id, partner_name, city_name, verified_funds_pkr, donation_box_count, reporting_period)
VALUES
  ('PUB-LB-001', 'Al Aman Welfare Foundation', 'Karachi', 425000, 42, 'Illustrative monthly sample'),
  ('PUB-LB-002', 'Khidmat-e-Khalq Foundation', 'Faisalabad', 368500, 36, 'Illustrative monthly sample'),
  ('PUB-LB-003', 'Community Care Network', 'Hyderabad', 312250, 31, 'Illustrative monthly sample'),
  ('PUB-LB-004', 'Bright Future Foundation', 'Lahore', 286750, 28, 'Illustrative monthly sample'),
  ('PUB-LB-005', 'Green Crescent Society', 'Islamabad', 241500, 24, 'Illustrative monthly sample'),
  ('PUB-LB-006', 'Unity Retail Partners', 'Multan', 198000, 21, 'Illustrative monthly sample')
ON CONFLICT (demo_id) DO UPDATE SET
  partner_name = EXCLUDED.partner_name,
  city_name = EXCLUDED.city_name,
  verified_funds_pkr = EXCLUDED.verified_funds_pkr,
  donation_box_count = EXCLUDED.donation_box_count,
  reporting_period = EXCLUDED.reporting_period,
  updated_at = CURRENT_TIMESTAMP;
