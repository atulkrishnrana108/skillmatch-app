import { computeMatch, recommendationRank } from "@/lib/matching";
import { relatedSkillEvidence } from "@/lib/skill-evidence";
import { extractExperienceMonths } from "@/lib/skills";
import { db, dbReady } from "@/db";
import { analyses, jobMatches, jobs, savedJobs } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await dbReady;
  const { id } = await params;
  const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id)).limit(1);
  if (!analysis) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const matches = await db.select().from(jobMatches).where(eq(jobMatches.analysisId, id)).orderBy(desc(jobMatches.matchScore));
  const saved = await db.select({ jobId: savedJobs.jobId }).from(savedJobs);
  const savedSet = new Set(saved.map(s => s.jobId));
  const skills = analysis.extractedSkills || [];
  const evidence = relatedSkillEvidence(analysis.rawText, skills);
  const years = extractExperienceMonths(analysis.rawText) / 12;

  const enriched = [];
  for (const m of matches) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, m.jobId)).limit(1);
    if (job) {
      const { relatedSkills, breakdown, matchScore, matchedSkills, missingSkills } = computeMatch(skills, job as any, years, evidence);
      enriched.push({ ...m, matchScore, matchedSkills, missingSkills, relatedSkills, breakdown, job: { ...job, isSaved: savedSet.has(job.id) } });
    }
  }

  if (analysis.jobSearchMessage) enriched.sort((a, b) => b.matchScore - a.matchScore);
  else enriched.sort((a, b) => recommendationRank(b.matchScore, b.job, analysis.detectedRole || "") - recommendationRank(a.matchScore, a.job, analysis.detectedRole || "") || b.matchScore - a.matchScore);
  return NextResponse.json({ analysis, matches: enriched });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await dbReady;
  const { id } = await params;
  await db.delete(jobMatches).where(eq(jobMatches.analysisId, id));
  await db.delete(analyses).where(eq(analyses.id, id));
  return NextResponse.json({ ok: true });
}
