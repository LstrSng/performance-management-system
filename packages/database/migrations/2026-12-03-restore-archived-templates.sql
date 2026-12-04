-- Step 1 of 2: a template is a draft or published again. Archive is gone from the app.
--
-- It returns each archived KPI and behavioral template to the status it had: published when a
-- version of it is frozen (a publish froze it), otherwise draft. Then it stops the database from
-- taking the status 'archived'. It keeps the archived_at column, so the old backend still runs.
-- Step 2 (2026-12-03-drop-template-archived-at.sql) removes the column later.
--
-- Run it with the new code: the new web rejects the status 'archived'. Running it again changes
-- nothing more. A restored template is listed again and can be chosen for a cycle.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-03-restore-archived-templates.sql

-- Before: each template that changes, and the status it gets.
SELECT 'kpi' AS kind, t.template_id, t.name, t.position,
       CASE WHEN EXISTS (SELECT 1 FROM pms.kpi_template_versions v
                          WHERE v.template_id = t.template_id AND v.frozen_at IS NOT NULL)
            THEN 'published' ELSE 'draft' END AS new_status
  FROM pms.kpi_goal_templates t
 WHERE t.status = 'archived'
UNION ALL
SELECT 'behavioral', t.template_id, t.name, NULL,
       CASE WHEN EXISTS (SELECT 1 FROM pms.behavioral_template_versions v
                          WHERE v.template_id = t.template_id AND v.frozen_at IS NOT NULL)
            THEN 'published' ELSE 'draft' END
  FROM pms.behavioral_templates t
 WHERE t.status = 'archived';

-- Before: the status checks as they are.
SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint
 WHERE contype = 'c'
   AND conrelid IN ('pms.kpi_goal_templates'::regclass, 'pms.behavioral_templates'::regclass)
   AND pg_get_constraintdef(oid) LIKE '%status%';

BEGIN;

UPDATE pms.kpi_goal_templates t
   SET status = CASE WHEN EXISTS (SELECT 1 FROM pms.kpi_template_versions v
                                   WHERE v.template_id = t.template_id AND v.frozen_at IS NOT NULL)
                     THEN 'published' ELSE 'draft' END
 WHERE t.status = 'archived';

ALTER TABLE pms.kpi_goal_templates DROP CONSTRAINT IF EXISTS kpi_goal_templates_status_check;
ALTER TABLE pms.kpi_goal_templates ADD CONSTRAINT kpi_goal_templates_status_check
    CHECK (status IN ('draft','published'));

UPDATE pms.behavioral_templates t
   SET status = CASE WHEN EXISTS (SELECT 1 FROM pms.behavioral_template_versions v
                                   WHERE v.template_id = t.template_id AND v.frozen_at IS NOT NULL)
                     THEN 'published' ELSE 'draft' END
 WHERE t.status = 'archived';

ALTER TABLE pms.behavioral_templates DROP CONSTRAINT IF EXISTS behavioral_templates_status_check;
ALTER TABLE pms.behavioral_templates ADD CONSTRAINT behavioral_templates_status_check
    CHECK (status IN ('draft','published'));

COMMIT;

-- After: no template is archived, and each table has one status check.
SELECT 'kpi' AS kind, status, count(*) FROM pms.kpi_goal_templates GROUP BY status
UNION ALL
SELECT 'behavioral', status, count(*) FROM pms.behavioral_templates GROUP BY status
ORDER BY 1, 2;

SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint
 WHERE contype = 'c'
   AND conrelid IN ('pms.kpi_goal_templates'::regclass, 'pms.behavioral_templates'::regclass)
   AND pg_get_constraintdef(oid) LIKE '%status%';
