-- pms.employees.gender no longer allows 'other' (supervisor decision, 2026-12-07).
-- schema.sql now lists male, female, and prefer_not_to_say only.
--
-- What it does: replaces the CHECK on pms.employees.gender. It stops if a row still holds
-- 'other', so those rows must be changed first. Running it again changes nothing more.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-07-employees-gender-no-other.sql

BEGIN;

ALTER TABLE pms.employees DROP CONSTRAINT IF EXISTS employees_gender_check;
ALTER TABLE pms.employees ADD CONSTRAINT employees_gender_check
    CHECK (gender IN ('male', 'female', 'prefer_not_to_say'));

COMMIT;
