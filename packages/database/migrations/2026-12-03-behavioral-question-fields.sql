-- Expand step: a behavioral question gets a description, and three new question types:
-- multi_select, dropdown, and title_description (a block of text that takes no answer).
-- Answers need no new column: pms.assignment_responses.answers_json is jsonb.
--
-- It only adds. It changes no row, and the old backend still runs after it.
-- Run it before the new backend starts: the new entity maps the description column.
-- Running it again changes nothing more.
--
--   psql "<your connection>" -v ON_ERROR_STOP=1 -f packages/database/migrations/2026-12-03-behavioral-question-fields.sql

BEGIN;

ALTER TABLE pms.behavioral_questions ADD COLUMN IF NOT EXISTS description text;

-- A database may hold the old type check under another name, or not at all:
-- find it by the column it covers.
DO $$
DECLARE found record;
BEGIN
    FOR found IN
        SELECT c.conname FROM pg_constraint c
         WHERE c.contype = 'c'
           AND c.conrelid = 'pms.behavioral_questions'::regclass
           AND c.conkey = ARRAY[(SELECT a.attnum FROM pg_attribute a
                                  WHERE a.attrelid = c.conrelid AND a.attname = 'question_type')]
    LOOP
        EXECUTE format('ALTER TABLE pms.behavioral_questions DROP CONSTRAINT %I', found.conname);
    END LOOP;
END $$;

ALTER TABLE pms.behavioral_questions ADD CONSTRAINT behavioral_questions_question_type_check
    CHECK (question_type IN ('rating_scale','short_answer','paragraph','multiple_choice','multi_select','dropdown','title_description'));

COMMIT;

-- Check after the commit: the description column, and one type check with seven types.
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'pms' AND table_name = 'behavioral_questions' AND column_name = 'description';

SELECT conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint
 WHERE contype = 'c' AND conrelid = 'pms.behavioral_questions'::regclass;
