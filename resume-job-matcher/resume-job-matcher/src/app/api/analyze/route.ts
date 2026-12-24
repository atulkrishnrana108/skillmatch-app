import { db, dbReady } from "@/db";
import { analyses, jobs, jobMatches } from "@/db/schema";
import { NextRequest, NextResponse } from "next/server";
import { extractSkills, extractExperienceMonths, extractEducation, extractProjects, detectRole, calculateAtsScore } from "@/lib/skills";
import { computeMatch } from "@/lib/matching";
import { searchLiveJobs } from "@/lib/live-jobs";
import { matchesPreferences, matchesRole } from "@/lib/job-preferences";
import { relatedSkillEvidence } from "@/lib/skill-evidence";
import { SEED_JOBS } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

async function ensureJobs() {
  const existing = await db.select({ id: jobs.id }).from(jobs).limit(1);
  if (existing.length === 0) {
    for (const j of SEED_JOBS) {
      await db.insert(jobs).values({
        title: j.title, company: j.company, country: j.country, city: j.city,
        type: j.type, workplace: j.workplace, requiredSkills: j.requiredSkills,
        preferredSkills: j.preferredSkills, salaryMin: j.salaryMin, salaryMax: j.salaryMax,
        currency: j.currency, experienceLevel: j.experienceLevel, description: j.description,
        postedDaysAgo: j.postedDaysAgo, applicants: j.applicants, logoColor: j.logoColor, isFeatured: j.isFeatured,
      });
    }
  }
}

export async function POST(req: NextRequest) {
  await dbReady;
  if (process.env.JOB_FEED_MODE === "sample") await ensureJobs();
  let targetRole: string | null = null;
  let text = "";
  let fileName: string | null = null;
  let targetCountry: string | null = null;
  let targetCity: string | null = null;
  let targetType: string | null = null;
  let targetWorkplace: string | null = null;

  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    fileName = (form.get("fileName") as string) || file?.name || null;
    targetRole = String(form.get("targetRole") || "").trim().slice(0, 80) || null;
    targetCountry = (form.get("targetCountry") as string) || null;
    targetCity = (form.get("targetCity") as string) || null;
    targetType = (form.get("targetType") as string) || null;
    targetWorkplace = (form.get("targetWorkplace") as string) || null;

    if (file) {
      const buf = Buffer.from(await file.arrayBuffer());
      const name = file.name.toLowerCase();
      try {
        if (name.endsWith(".pdf")) {
          const { PDFParse } = await import("pdf-parse");
          const parser = new PDFParse({ data: buf });
          try {
            const parsed = await parser.getText();
            text = parsed.text || "";
          } finally {
            await parser.destroy();
          }
        } else if (name.endsWith(".docx")) {
          const mammoth = require("mammoth");
          const result = await mammoth.extractRawText({ buffer: buf });
          text = result.value || "";
        } else {
          text = buf.toString("utf-8");
        }
      } catch (e) {
        // fallback to text
        text = buf.toString("utf-8");
      }
    } else {
      text = (form.get("text") as string) || "";
    }
  } else {
    const body = await req.json().catch(() => ({}));
    text = body.text || "";
    fileName = body.fileName || null;
    targetRole = typeof body.targetRole === "string" ? body.targetRole.trim().slice(0, 80) || null : null;
    targetCountry = body.targetCountry || null;
    targetCity = body.targetCity || null;
    targetType = body.targetType || null;
    targetWorkplace = body.targetWorkplace || null;
  }

  if (!text || text.trim().length < 50) {
    return NextResponse.json({ error: "Resume text is too short. Please paste at least a few lines or upload a file." }, { status: 400 });
  }

  const skills = extractSkills(text);
  const experienceMonths = extractExperienceMonths(text);
  const experienceYears = Math.floor(experienceMonths / 12);
  const evidence = relatedSkillEvidence(text, skills);
  const education = extractEducation(text);
  const projects = extractProjects(text);
  const detectedRole = detectRole(text, skills);
  const atsScore = calculateAtsScore({ skills, experienceYears: experienceMonths / 12, education, projects, textLength: text.length });

  const preferences = { role: targetRole || detectedRole, country: targetCountry, city: targetCity, type: targetType, workplace: targetWorkplace };
  let candidates: Awaited<ReturnType<typeof searchLiveJobs>>["jobs"];
  let jobSearchMessage: string;
  if (process.env.JOB_FEED_MODE === "sample") {
    candidates = (await db.select().from(jobs)).filter(j => !j.externalId && matchesPreferences(j, preferences) && matchesRole(j.title, preferences.role)).map(j => ({ ...j, isSaved: false }));
    jobSearchMessage = "Sample listings for testing only.";
  } else {
    const result = await searchLiveJobs(preferences);
    candidates = result.jobs;
    jobSearchMessage = result.message;
  }

  const [analysis] = await db.insert(analyses).values({
    rawText: text.slice(0, 20000),
    fileName,
    detectedRole,
    targetRole,
    jobSearchMessage,
    extractedSkills: skills,
    experienceYears,
    education,
    projects,
    atsScore,
    skillCount: skills.length,
    targetCountry: targetCountry && targetCountry !== "All" ? targetCountry : null,
    targetCity: targetCity && targetCity !== "All" ? targetCity : null,
    targetType: targetType && targetType !== "All" ? targetType : null,
    targetWorkplace: targetWorkplace && targetWorkplace !== "All" ? targetWorkplace : null,
  }).returning();

  const scored = candidates.map(job => {
    const m = computeMatch(skills, job as any, experienceMonths / 12, evidence);
    return { job, ...m };
  }).sort((a, b) => b.matchScore - a.matchScore);

  // Save top 20 matches
  for (const s of scored.slice(0, 20)) {
    await db.insert(jobMatches).values({
      analysisId: analysis.id,
      jobId: s.job.id,
      matchScore: s.matchScore,
      matchedSkills: s.matchedSkills,
      missingSkills: s.missingSkills,
    });
  }

  return NextResponse.json({
    analysis,
    matches: scored.slice(0, 20).map(s => ({
      job: s.job,
      matchScore: s.matchScore,
      matchedSkills: s.matchedSkills,
      missingSkills: s.missingSkills, relatedSkills: s.relatedSkills, breakdown: s.breakdown,
    })),
    allScoredCount: scored.length,
  });
}
