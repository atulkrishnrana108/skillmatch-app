SkillMatch More Jobs

1. Extract the ZIP on your computer.
2. On GitHub open skillmatch-app, then resume-job-matcher on the main branch.
3. Choose Add file > Upload files.
4. Drag ONLY the src folder from this extracted package into the upload area.
   Before committing, confirm the paths start with src/ and include
   src/lib/public-career-feeds.ts and src/app/jobs/page.tsx.
   If the upload page flattens folders, upload each file to its matching folder.
5. Commit the changes. Vercel will start a new deployment if Git integration is enabled.
6. If the deployment or job page reports missing database columns or job_feed_cache,
   open the same Neon database used by Vercel. In Query, turn off Read-only and
   run NEON-SETUP.sql as one statement. It adds missing columns, an index and
   the feed cache table. It does not delete existing data.
7. Open /jobs after Vercel shows Ready. Use All sources or select a source.

Do not upload NEON-SETUP.sql or this README into src.
The new Greenhouse and Lever feeds use a small list of public employer boards.
Arbeitnow supplies its public board feed. Availability and location vary.
LinkedIn, Indeed, Naukri, Internshala and NCS open external search or board pages.
External board results do not appear as scored listings inside SkillMatch.
