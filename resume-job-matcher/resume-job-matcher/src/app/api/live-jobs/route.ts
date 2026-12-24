import { NextRequest, NextResponse } from "next/server";
import { searchLiveJobs } from "@/lib/live-jobs";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const result = await searchLiveJobs({ query: p.get("q"), country: p.get("country"), city: p.get("city"), type: p.get("type"), workplace: p.get("workplace") });
  const level = p.get("level");
  if (level && level !== "All") {
    const jobs = result.jobs.filter(j => j.experienceLevel === level || (level === "Entry" && j.experienceLevel === "Junior"));
    const sourceStatus = result.sourceStatus.map(s => ({ ...s, count: jobs.filter(j => j.sourceName === s.source).length }));
    return NextResponse.json({ ...result, jobs, sourceStatus });
  }
  return NextResponse.json(result);
}
