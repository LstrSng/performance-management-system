-- ============================================================================
-- 5. Behavioral Assessment Templates
-- ============================================================================
-- Defines versioned behavioral forms, sections, questions, and answer options.

-- Stores the company-level behavioral assessment template.
CREATE TABLE IF NOT EXISTS pms.behavioral_templates (
    template_id     uuid PRIMARY KEY,
    company         text NOT NULL,
    -- name, description, category, and review_type: required in the API for a new template.
    -- NULL for rows made before the columns existed.
    name            text,
    description     text,
    category        text CHECK (category IN ('general_performance','self_assessment','manager_evaluation','peer_feedback','feedback_360','probationary_evaluation','others')),
    review_type     text CHECK (review_type IN ('self','manager','peer','upward','hr','others')),
    status          text NOT NULL CHECK (status IN ('draft','published')),
    current_version integer NOT NULL DEFAULT 0,
    published_by    uuid,
    published_at    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Immutable, same split as KPI template versions.
-- Keeps the numbered history of a behavioral template.
CREATE TABLE IF NOT EXISTS pms.behavioral_template_versions (
    version_id  uuid PRIMARY KEY,
    template_id uuid NOT NULL REFERENCES pms.behavioral_templates(template_id),
    version     integer NOT NULL,
    frozen_at   timestamptz,
    created_by  uuid,
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (template_id, version)
);

-- Groups questions in display order within a template version.
CREATE TABLE IF NOT EXISTS pms.behavioral_sections (
    section_id  uuid PRIMARY KEY,
    version_id  uuid NOT NULL REFERENCES pms.behavioral_template_versions(version_id),
    title       text NOT NULL,
    sort_order  integer NOT NULL
);

-- Defines a question, its answer type, and display order.
CREATE TABLE IF NOT EXISTS pms.behavioral_questions (
    question_id         uuid PRIMARY KEY,
    section_id          uuid NOT NULL REFERENCES pms.behavioral_sections(section_id),
    prompt              text NOT NULL,
    -- The words under the prompt. NULL when HR wrote none.
    description         text,
    -- title_description is a block of text: it takes no answer and is never required.
    question_type       text NOT NULL CHECK (question_type IN ('rating_scale','short_answer','paragraph','multiple_choice','multi_select','dropdown','title_description')),
    is_required         boolean NOT NULL DEFAULT true,
    allow_not_observed  boolean,   -- rating_scale only
    sort_order          integer NOT NULL
);

-- Stores selectable answers for choice questions.
CREATE TABLE IF NOT EXISTS pms.behavioral_choice_options (
    option_id   uuid PRIMARY KEY,
    question_id uuid NOT NULL REFERENCES pms.behavioral_questions(question_id),
    label       text NOT NULL,
    UNIQUE (question_id, label)
);
