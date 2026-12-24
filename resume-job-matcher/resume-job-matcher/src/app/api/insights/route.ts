import { db, dbReady } from "@/db";
import { analyses, jobs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { estimateSalary, generateSuggestions, generateCoverLetter, atsBreakdown, categoryBreakdown } from "@/lib/insights";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  await dbReady;
  const body = await req.json().catch(() => ({}));
  const { analysisId, country, city, jobId } = body;

  const [a] = await db.select().from(analyses).where(eq(analyses.id, analysisId)).limit(1);
  if (!a) return NextResponse.json({ error: "Analysis not found" }, { status: 404 });

  const skills = a.extractedSkills || [];
  const salary = estimateSalary({
    skills,
    experienceYears: a.experienceYears || 0,
    country: country || a.targetCountry || "United States",
    city: city || a.targetCity || "Remote",
    role: a.detectedRole || "Software Engineer",
  });

  const suggestions = generateSuggestions({
    skills,
    experienceYears: a.experienceYears || 0,
    education: a.education,
    projects: a.projects || [],
    atsScore: a.atsScore || 0,
    role: a.detectedRole || "Software Engineer",
  });

  let coverLetter = "";
  let jobInfo = null;
  if (jobId) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
    if (job) {
      jobInfo = { title: job.title, company: job.company, city: job.city, country: job.country };
      coverLetter = generateCoverLetter({
        role: a.detectedRole || "Software Engineer",
        skills,
        experienceYears: a.experienceYears || 0,
        jobTitle: job.title,
        company: job.company,
      });
    }
  } else {
    coverLetter = generateCoverLetter({
      role: a.detectedRole || "Software Engineer",
      skills,
      experienceYears: a.experienceYears || 0,
    });
  }

  const breakdown = atsBreakdown({
    skills,
    experienceYears: a.experienceYears || 0,
    education: a.education,
    projects: a.projects || [],
    textLength: (a.rawText || "").length,
  });

  const categories = categoryBreakdown(skills);

  return NextResponse.json({ salary, suggestions, coverLetter, jobInfo, breakdown, categories });
}
