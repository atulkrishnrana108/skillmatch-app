DO $skillmatch$
BEGIN
  ALTER TABLE jobs ADD COLUMN IF NOT EXISTS external_id text;
  ALTER TABLE jobs ADD COLUMN IF NOT EXISTS source_name text;
  ALTER TABLE jobs ADD COLUMN IF NOT EXISTS application_url text;
  ALTER TABLE jobs ADD COLUMN IF NOT EXISTS expires_at timestamp;
  CREATE UNIQUE INDEX IF NOT EXISTS jobs_external_id_unique ON jobs(external_id);
  CREATE TABLE IF NOT EXISTS job_feed_cache (
    name text PRIMARY KEY,
    payload jsonb NOT NULL,
    fetched_at timestamp NOT NULL
  );
END;
$skillmatch$;
