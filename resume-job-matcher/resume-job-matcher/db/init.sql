CREATE TABLE IF NOT EXISTS analyses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), raw_text text NOT NULL, file_name text,
 detected_role text DEFAULT 'General', extracted_skills jsonb DEFAULT '[]', experience_years integer DEFAULT 0,
 education text, projects jsonb DEFAULT '[]', ats_score integer DEFAULT 0, skill_count integer DEFAULT 0,
 target_country text, target_city text, target_type text, target_workplace text, created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, company text NOT NULL,
 country text NOT NULL, city text NOT NULL, type text NOT NULL, workplace text NOT NULL,
 required_skills jsonb DEFAULT '[]', preferred_skills jsonb DEFAULT '[]', salary_min integer, salary_max integer,
 currency text DEFAULT 'USD', experience_level text DEFAULT 'Mid', description text NOT NULL,
 posted_days_ago integer DEFAULT 1, applicants integer DEFAULT 0, logo_color text DEFAULT '#6366F1',
 is_featured boolean DEFAULT false, created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS job_matches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), analysis_id uuid NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
 job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, match_score integer NOT NULL,
 matched_skills jsonb DEFAULT '[]', missing_skills jsonb DEFAULT '[]', created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS saved_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE CASCADE,
 created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS report_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), analysis_id uuid NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
 reviewer text NOT NULL, rating integer NOT NULL, feedback text NOT NULL, created_at timestamp NOT NULL DEFAULT now()
);
ALTER TABLE analyses ADD COLUMN IF NOT EXISTS target_role text;
ALTER TABLE analyses ADD COLUMN IF NOT EXISTS job_search_message text;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS external_id text;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS source_name text;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS application_url text;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS expires_at timestamp;
CREATE UNIQUE INDEX IF NOT EXISTS jobs_external_id_unique ON jobs(external_id);

CREATE TABLE IF NOT EXISTS job_feed_cache (
 name text PRIMARY KEY, payload jsonb NOT NULL, fetched_at timestamp NOT NULL
);
