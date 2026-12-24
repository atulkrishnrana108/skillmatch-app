import { db, dbReady } from "@/db";
import { savedJobs, jobs } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  await dbReady;
  const saved = await db.select().from(savedJobs).orderBy(desc(savedJobs.createdAt));
  const result = [];
  for (const s of saved) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, s.jobId)).limit(1);
    if (job) result.push({ ...job, savedAt: s.createdAt, isSaved: true });
  }
  return NextResponse.json({ jobs: result });
}

export async function POST(req: NextRequest) {
  await dbReady;
  const { jobId } = await req.json();
  if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });
  const existing = await db.select().from(savedJobs).where(eq(savedJobs.jobId, jobId)).limit(1);
  if (existing.length > 0) {
    await db.delete(savedJobs).where(eq(savedJobs.jobId, jobId));
    return NextResponse.json({ saved: false });
  }
  await db.insert(savedJobs).values({ jobId });
  return NextResponse.json({ saved: true });
}
