import { db, dbReady } from "@/db";
import { jobs, analyses } from "@/db/schema";
import { sql, isNotNull, or, isNull, gt, and, desc } from "drizzle-orm";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  await dbReady;
  const live = and(isNotNull(jobs.externalId), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, new Date())));
  const jobCount = await db.select({ c: sql<number>`count(*)::int` }).from(jobs).where(live);
  const analysisCount = await db.select({ c: sql<number>`count(*)::int` }).from(analyses);
  const countries = await db.selectDistinct({ country: jobs.country }).from(jobs).where(live);
  const cities = await db.selectDistinct({ city: jobs.city }).from(jobs).where(live);
  const featured = await db.select().from(jobs).where(live).orderBy(desc(jobs.createdAt)).limit(6);
  return NextResponse.json({ totalJobs: jobCount[0]?.c || 0, totalAnalyses: analysisCount[0]?.c || 0, totalCountries: countries.length, totalCities: cities.length, featured });
}
