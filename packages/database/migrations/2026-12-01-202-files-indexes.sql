-- Expand step for the 202 Files module: an index on every foreign key of its three tables.
-- The lists of journal entries and notices of one employee, and the delete checks of
-- pms.employees and pms.cycles, read these columns.
--
-- It only creates indexes. It changes no row, and it reads no other schema.
-- Running it again changes nothing more. Run it before the backend of the 202 Files module.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-01-202-files-indexes.sql

BEGIN;

CREATE INDEX IF NOT EXISTS journal_entries_employee_id_idx ON pms.journal_entries (employee_id);
CREATE INDEX IF NOT EXISTS journal_entries_author_id_idx ON pms.journal_entries (author_id);
CREATE INDEX IF NOT EXISTS journal_entries_cycle_id_idx ON pms.journal_entries (cycle_id);
CREATE INDEX IF NOT EXISTS nte_notices_employee_id_idx ON pms.nte_notices (employee_id);
CREATE INDEX IF NOT EXISTS nte_read_receipts_employee_id_idx ON pms.nte_read_receipts (employee_id);

COMMIT;

-- Check after the commit. Expected: five rows.
SELECT indexname
FROM pg_indexes
WHERE schemaname = 'pms'
  AND indexname IN (
    'journal_entries_employee_id_idx',
    'journal_entries_author_id_idx',
    'journal_entries_cycle_id_idx',
    'nte_notices_employee_id_idx',
    'nte_read_receipts_employee_id_idx'
  );
