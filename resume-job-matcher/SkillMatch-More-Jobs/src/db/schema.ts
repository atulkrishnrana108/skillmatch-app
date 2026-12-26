import { pgTable, uuid, text, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";

export const analyses = pgTable("analyses", {
  id: uuid("id").defaultRandom().primaryKey(),
  rawText: text("raw_text").notNull(),
  fileName: text("file_name"),
  detectedRole: text("detected_role").default("General"),
  extractedSkills: jsonb("extracted_skills").$type<string[]>().default([]),
  experienceYears: integer("experience_years").default(0),
  education: text("education"),
  projects: jsonb("projects").$type<string[]>().default([]),
  atsScore: integer("ats_score").default(0),
  skillCount: integer("skill_count").default(0),
  targetCountry: text("target_country"),
  targetCity: text("target_city"),
  targetType: text("target_type"),
  targetWorkplace: text("target_workplace"),
  targetRole: text("target_role"),
  jobSearchMessage: text("job_search_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const jobs = pgTable("jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  country: text("country").notNull(),
  city: text("city").notNull(),
  type: text("type").notNull(), // Full-time, Part-time, Contract, Internship, Freelance
  workplace: text("workplace").notNull(), // Remote, Hybrid, On-site
  requiredSkills: jsonb("required_skills").$type<string[]>().default([]),
  preferredSkills: jsonb("preferred_skills").$type<string[]>().default([]),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  currency: text("currency").default("USD"),
  experienceLevel: text("experience_level").default("Mid"),
  description: text("description").notNull(),
  postedDaysAgo: integer("posted_days_ago").default(1),
  applicants: integer("applicants").default(0),
  logoColor: text("logo_color").default("#6366F1"),
  isFeatured: boolean("is_featured").default(false),
  externalId: text("external_id").unique(),
  sourceName: text("source_name"),
  applicationUrl: text("application_url"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const jobMatches = pgTable("job_matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  analysisId: uuid("analysis_id").references(() => analyses.id, { onDelete: "cascade" }).notNull(),
  jobId: uuid("job_id").references(() => jobs.id, { onDelete: "cascade" }).notNull(),
  matchScore: integer("match_score").notNull(),
  matchedSkills: jsonb("matched_skills").$type<string[]>().default([]),
  missingSkills: jsonb("missing_skills").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedJobs = pgTable("saved_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobId: uuid("job_id").references(() => jobs.id, { onDelete: "cascade" }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reportReviews = pgTable("report_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  analysisId: uuid("analysis_id").references(() => analyses.id, { onDelete: "cascade" }).notNull(),
  reviewer: text("reviewer").notNull(),
  rating: integer("rating").notNull(),
  feedback: text("feedback").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const jobFeedCache = pgTable("job_feed_cache", {
  name: text("name").primaryKey(),
  payload: jsonb("payload").$type<unknown[]>().notNull(),
  fetchedAt: timestamp("fetched_at").notNull(),
});
