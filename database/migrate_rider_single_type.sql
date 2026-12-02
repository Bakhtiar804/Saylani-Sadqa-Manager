BEGIN;

ALTER TABLE riders DROP CONSTRAINT IF EXISTS riders_officer_type_check;
ALTER TABLE riders DROP COLUMN IF EXISTS officer_type;

COMMIT;
