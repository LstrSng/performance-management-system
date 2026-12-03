-- Expand step for the PIP module (PRD section 12).
-- Adds the PRD fields that pms.pip_plans and pms.pip_weeks lack, one update and one
-- assessment per week, and an index on every foreign key of the five PIP tables.
--
-- Expand only: every new column is nullable, and nothing is dropped or rewritten.
-- It stops with a message when a week already holds two updates or two assessments.
-- Running it again changes nothing more. Run it before the backend of the PIP module.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-03-pip-expand.sql

BEGIN;

-- Pip-003: a manual plan has a title and a reason. Pip-001: the employee acknowledges.
ALTER TABLE pms.pip_plans ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE pms.pip_plans ADD COLUMN IF NOT EXISTS enrollment_reason text;
ALTER TABLE pms.pip_plans ADD COLUMN IF NOT EXISTS acknowledged_at timestamptz;

-- Pip-006: the actions or deliverables of a week, and the support it gets.
ALTER TABLE pms.pip_weeks ADD COLUMN IF NOT EXISTS actions text;
ALTER TABLE pms.pip_weeks ADD COLUMN IF NOT EXISTS support text;

DO $$
BEGIN
  IF EXISTS (SELECT week_id FROM pms.pip_week_updates GROUP BY week_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'A PIP week holds two updates. Keep one per week, then run this script again.';
  END IF;
  IF EXISTS (SELECT week_id FROM pms.pip_week_assessments GROUP BY week_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'A PIP week holds two assessments. Keep one per week, then run this script again.';
  END IF;
END
$$;

-- One update and one assessment per week: a retried write hits the key, not a second row.
CREATE UNIQUE INDEX IF NOT EXISTS pip_week_updates_week_id_key ON pms.pip_week_updates (week_id);
CREATE UNIQUE INDEX IF NOT EXISTS pip_week_assessments_week_id_key ON pms.pip_week_assessments (week_id);

CREATE INDEX IF NOT EXISTS pip_plans_employee_id_idx ON pms.pip_plans (employee_id);
CREATE INDEX IF NOT EXISTS pip_plans_linked_evaluation_snapshot_id_idx ON pms.pip_plans (linked_evaluation_snapshot_id);
CREATE INDEX IF NOT EXISTS pip_sources_cycle_id_idx ON pms.pip_sources (cycle_id);
CREATE INDEX IF NOT EXISTS pip_sources_indicator_id_idx ON pms.pip_sources (indicator_id);
CREATE INDEX IF NOT EXISTS pip_weeks_plan_id_idx ON pms.pip_weeks (plan_id);
CREATE INDEX IF NOT EXISTS pip_weeks_source_id_idx ON pms.pip_weeks (source_id);
CREATE INDEX IF NOT EXISTS pip_weeks_follow_up_of_week_id_idx ON pms.pip_weeks (follow_up_of_week_id);
CREATE INDEX IF NOT EXISTS pip_week_updates_employee_id_idx ON pms.pip_week_updates (employee_id);
CREATE INDEX IF NOT EXISTS pip_week_assessments_update_id_idx ON pms.pip_week_assessments (update_id);

COMMIT;

-- Check after the commit. Expected: five columns, then eleven indexes.
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'pms'
  AND (table_name, column_name) IN (
    ('pip_plans', 'title'), ('pip_plans', 'enrollment_reason'), ('pip_plans', 'acknowledged_at'),
    ('pip_weeks', 'actions'), ('pip_weeks', 'support')
  );

SELECT indexname
FROM pg_indexes
WHERE schemaname = 'pms'
  AND indexname LIKE 'pip\_%'
  AND (indexname LIKE '%\_idx' OR indexname LIKE '%\_week\_id\_key');
