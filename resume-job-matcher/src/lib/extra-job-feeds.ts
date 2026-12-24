import { db } from "@/db";
import { jobFeedCache } from "@/db/schema";
import { eq } from "drizzle-orm";
import { extractSkills } from "@/lib/skills";
import { matchesRole, matchesSearch, listingType, roleQuery, type JobPreferences } from "@/lib/job-preferences";
import type { Posting } from "@/lib/live-jobs";

const plain = (v: unknown) => String(v || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const url = (v: unknown) => { try { const u = new URL(String(v)); return /^https?:$/.test(u.protocol) ? String(v) : ""; } catch { return ""; } };
const age = (v: unknown) => { const n = Date.parse(String(v)); return Number.isFinite(n) ? Math.max(0, Math.floor((Date.now()-n)/86400000)) : 0; };
const level = (s: string) => /\b(intern|internship|junior|graduate|trainee|entry)\b/i.test(s) ? "Junior" : /\b(senior|lead|principal|staff)\b/i.test(s) ? "Senior" : "Unspecified";
const jobTypes: Record<string,string> = { full_time:"Full-time", "full-time":"Full-time", part_time:"Part-time", "part-time":"Part-time", contract:"Contract", freelance:"Freelance", internship:"Internship", "work-from-home":"Unspecified" };
const base = { preferredSkills: [], applicants: 0, logoColor: "#6366F1", isFeatured: false };

async function youthPost(endpoint: string, body: object) {
  const r = await fetch("https://mcp.youth4work.com/api/v1/public/tools/" + endpoint, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000), cache: "no-store"
  });
  if (!r.ok) throw Error("Youth4work unavailable");
  return r.json();
}

export async function youth4work(p: JobPreferences): Promise<Posting[]> {
  const out: Posting[] = [];
  const typeMap: Record<string,string> = { "Full-time":"full-time", "Part-time":"part-time", Internship:"internship" };
  for (let page = 1; page <= 2; page++) {
    const data = await youthPost("search_jobs", {
      ...(p.role && p.role !== "All" ? { query: roleQuery(p.role).slice(0,100) } : p.query ? { query: p.query.slice(0,100) } : {}),
      ...(p.city && p.city !== "All" && p.city.toLowerCase() !== "remote" ? { city: p.city } : {}),
      ...(p.type && typeMap[p.type] ? { type: typeMap[p.type] } : p.workplace === "Remote" ? { type: "work-from-home" } : {}), page
    });
    const rows: any[] = Array.isArray(data.results) ? data.results : [];
    for (const j of rows) {
      const title = plain(j.title), link = url(j.url), type = listingType(title, jobTypes[j.type]);
      if (!j.id || !link || !type || (p.type && p.type !== "All" && p.type !== type) || !matchesRole(title, p.role || "") ||
      !matchesSearch(title + " " + plain(j.company) + " " + plain(j.description) + " " + plain(j.skills),p.query)) continue;
      const skillText = Array.isArray(j.skills) ? j.skills.join(", ") : plain(j.skills);
      // Search results do not establish a workplace arrangement.
      out.push({ ...base, title, company: plain(j.company) || "Employer", country: "India", city: plain(j.city) || "Unspecified",
        type, workplace: j.type === "work-from-home" ? "Remote" : "Unspecified", requiredSkills: extractSkills(skillText), salaryMin: null, salaryMax: null, currency: "",
        experienceLevel: level(title), description: skillText ? "Listed skills: " + skillText : "See the original listing for details.",
        postedDaysAgo: age(j.posted), externalId: "youth4work:" + j.id, sourceName: "Youth4work", applicationUrl: link, expiresAt: null });
    }
    if (!data.hasMore || !rows.length) break;
  }
  return out.slice(0, 30);
}

let pending: Promise<any[]> | undefined;
async function remotiveRows(): Promise<any[]> {
  if (pending) return pending;
  pending = (async () => {
    const [cached] = await db.select().from(jobFeedCache).where(eq(jobFeedCache.name, "remotive")).limit(1);
    if (cached && Date.now() - cached.fetchedAt.getTime() < 6 * 60 * 60 * 1000) return cached.payload;
    const r = await fetch("https://remotive.com/api/remote-jobs", { signal: AbortSignal.timeout(25000), cache: "no-store" });
    if (!r.ok) throw Error("Remotive unavailable");
    const data = await r.json();
    if (!Array.isArray(data.jobs)) throw Error("Invalid Remotive feed");
    const payload = data.jobs.map((j: any) => ({ id: j.id, url: j.url, title: j.title, company_name: j.company_name,
      job_type: j.job_type, publication_date: j.publication_date, candidate_required_location: j.candidate_required_location,
      description: plain(j.description).slice(0,12000) }));
    const fetchedAt = new Date();
    await db.insert(jobFeedCache).values({ name: "remotive", payload, fetchedAt }).onConflictDoUpdate({
      target: jobFeedCache.name, set: { payload, fetchedAt }
    });
    return payload;
  })();
  try { return await pending; } finally { pending = undefined; }
}

export async function remotive(p: JobPreferences): Promise<Posting[]> {
  const rows = await remotiveRows(), out: Posting[] = [];
  for (const j of rows) {
    const title = plain(j.title), link = url(j.url), type = listingType(title, jobTypes[j.job_type]);
    const location = plain(j.candidate_required_location);
    if (!j.id || !link || !type || (p.type && p.type !== "All" && p.type !== type) || !matchesRole(title, p.role || "") ||
      !matchesSearch(title + " " + plain(j.company) + " " + plain(j.description) + " " + plain(j.skills),p.query)) continue;
    // Only include a selected country when the provider explicitly names it or says worldwide.
    if (p.country && p.country !== "All" && !/^worldwide$/i.test(location) &&
      !location.split(/[,;|]/).some(part => part.trim().toLowerCase() === p.country!.toLowerCase())) continue;
    const description = plain(j.description);
    if (!matchesSearch(title + " " + plain(j.company_name) + " " + description,p.query)) continue;
    out.push({ ...base, title, company: plain(j.company_name) || "Employer", country: p.country && p.country !== "All" ? p.country : location || "Unspecified",
      city: "Remote", type, workplace: "Remote", requiredSkills: extractSkills(description), salaryMin: null, salaryMax: null, currency: "",
      experienceLevel: level(title), description, postedDaysAgo: age(j.publication_date), externalId: "remotive:" + j.id,
      sourceName: "Remotive", applicationUrl: link, expiresAt: null });
    if (out.length >= 30) break;
  }
  return out;
}
