-- Step 2 of 2: remove the archive date of the KPI and behavioral templates.
--
-- Run it later, only when every database that uses these tables runs the code without Archive,
-- and after step 1 (2026-12-03-restore-archived-templates.sql). The old backend reads the column.
-- The dates in it are lost. The audit rows of past archives stay. Running it again changes nothing.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-03-drop-template-archived-at.sql

BEGIN;

ALTER TABLE pms.kpi_goal_templates DROP COLUMN IF EXISTS archived_at;
ALTER TABLE pms.behavioral_templates DROP COLUMN IF EXISTS archived_at;

COMMIT;

-- After: no row.
SELECT table_name, column_name
  FROM information_schema.columns
 WHERE table_schema = 'pms'
   AND table_name IN ('kpi_goal_templates', 'behavioral_templates')
   AND column_name = 'archived_at';
