import { db, dbReady } from "@/db";
import { jobs, savedJobs } from "@/db/schema";
import { eq, desc, and, ilike, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { SEED_JOBS } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

async function ensureSeeded() {
  const existing = await db.select({ id: jobs.id }).from(jobs).limit(1);
  if (existing.length === 0) {
    for (const j of SEED_JOBS) {
      await db.insert(jobs).values({
        title: j.title,
        company: j.company,
        country: j.country,
        city: j.city,
        type: j.type,
        workplace: j.workplace,
        requiredSkills: j.requiredSkills,
        preferredSkills: j.preferredSkills,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        currency: j.currency,
        experienceLevel: j.experienceLevel,
        description: j.description,
        postedDaysAgo: j.postedDaysAgo,
        applicants: j.applicants,
        logoColor: j.logoColor,
        isFeatured: j.isFeatured,
      });
    }
  }
}

export async function GET(req: NextRequest) {
  await dbReady;
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const country = searchParams.get("country");
  const city = searchParams.get("city");
  const type = searchParams.get("type");
  const workplace = searchParams.get("workplace");
  const level = searchParams.get("level");
  const q = searchParams.get("q");
  const featured = searchParams.get("featured");

  const conditions: any[] = [];
  if (country && country !== "All") conditions.push(eq(jobs.country, country));
  if (city && city !== "All") conditions.push(eq(jobs.city, city));
  if (type && type !== "All") conditions.push(eq(jobs.type, type));
  if (workplace && workplace !== "All") conditions.push(eq(jobs.workplace, workplace));
  if (level && level !== "All") conditions.push(eq(jobs.experienceLevel, level));
  if (featured === "true") conditions.push(eq(jobs.isFeatured, true));
  if (q) {
    conditions.push(
      or(
        ilike(jobs.title, `%${q}%`),
        ilike(jobs.company, `%${q}%`),
        ilike(jobs.description, `%${q}%`),
        ilike(jobs.city, `%${q}%`)
      )
    );
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select().from(jobs).where(where).orderBy(desc(jobs.isFeatured), jobs.postedDaysAgo).limit(100);

  const saved = await db.select({ jobId: savedJobs.jobId }).from(savedJobs);
  const savedSet = new Set(saved.map(s => s.jobId));

  return NextResponse.json({
    jobs: rows.map(r => ({ ...r, isSaved: savedSet.has(r.id) })),
    total: rows.length,
  });
}

export async function POST() {
  await dbReady;
  await ensureSeeded();
  const rows = await db.select().from(jobs);
  return NextResponse.json({ seeded: rows.length });
}
