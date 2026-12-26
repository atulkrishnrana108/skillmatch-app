import { db, dbReady } from "@/db";
import { jobs, savedJobs } from "@/db/schema";
import { extractSkills } from "@/lib/skills";
import { matchesPreferences, matchesRole, matchesSearch, listingType, roleQuery, type JobPreferences } from "@/lib/job-preferences";
import { youth4work, remotive } from "@/lib/extra-job-feeds";
import { publicCareerJobs } from "@/lib/public-career-feeds";
import { sql } from "drizzle-orm";

export type Posting = {
  title: string; company: string; country: string; city: string; type: string; workplace: string;
  requiredSkills: string[]; preferredSkills: string[]; salaryMin: number | null; salaryMax: number | null;
  currency: string; experienceLevel: string; description: string; postedDaysAgo: number;
  applicants: number; logoColor: string; isFeatured: boolean; externalId: string;
  sourceName: string; applicationUrl: string; expiresAt: Date | null;
};
const clean = (s: string = "") => String(s || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const safeUrl = (s: unknown) => { try { const u = new URL(String(s)); return /^https?:$/.test(u.protocol) ? String(s) : ""; } catch { return ""; } };
const types: Record<string,string> = { "Intern": "Internship", "Full Time": "Full-time", "Part Time": "Part-time", "Contractor": "Contract" };
const apiTypes: Record<string,string> = { "Internship": "Intern", "Full-time": "Full Time", "Part-time": "Part Time", "Contract": "Contractor" };
const level = (s: string) => /\b(intern|entry|junior|graduate|trainee)\b/i.test(s) ? "Junior" : /\b(senior|lead|principal|staff)\b/i.test(s) ? "Senior" : "Unspecified";
const annual = (n: unknown, period: string) => {
  const value = Number(n);
  const factor: Record<string,number> = { hourly: 2080, weekly: 52, fortnightly: 26, monthly: 12, annual: 1 };
  return value > 0 && factor[period || "annual"] ? Math.round(value * factor[period || "annual"]) : null;
};
const daysAgo = (date: number) => Number.isFinite(date) && date > 0 ? Math.max(0, Math.floor((Date.now()/1000-date)/86400)) : 0;
const countries: Record<string,string> = { "India":"in", "United States":"us", "United Kingdom":"gb", "Germany":"de", "Canada":"ca", "Australia":"au", "United Arab Emirates":"ae", "Singapore":"sg", "Netherlands":"nl", "France":"fr", "Japan":"jp", "Brazil":"br" };

async function himalayas(p: JobPreferences): Promise<Posting[]> {
  const params = new URLSearchParams();
  if (p.role && p.role !== "All") params.set("q", roleQuery(p.role));
  else if (p.query) params.set("q", p.query);
  if (p.country && p.country !== "All") params.set("country", p.country);
  if (p.type && apiTypes[p.type]) params.set("employment_type", apiTypes[p.type]);
  const out: Posting[] = [];
  for (let page = 1; page <= 3; page++) {
    params.set("page", String(page));
    const res = await fetch("https://himalayas.app/jobs/api/search?" + params, { signal: AbortSignal.timeout(9000), cache: "no-store" });
    if (!res.ok) throw Error("Himalayas unavailable");
    const data = await res.json();
    const rows: any[] = Array.isArray(data.jobs) ? data.jobs : [];
    for (const j of rows) {
      const url = safeUrl(j.applicationLink), type = listingType(clean(j.title), types[j.employmentType]);
      const expiry = Number(j.expiryDate || 0);
      if (!j.guid || !url || !type || (expiry && expiry * 1000 < Date.now())) continue;
      const desc = clean(j.description || j.excerpt || "").slice(0, 12000);
      const restrictions: string[] = Array.isArray(j.locationRestrictions) ? j.locationRestrictions : [];
      out.push({ title: clean(j.title), company: clean(j.companyName) || "Employer", country: p.country && p.country !== "All" ? p.country : restrictions.join(", ") || "Worldwide",
        city: "Remote", type, workplace: "Remote", requiredSkills: extractSkills(desc), preferredSkills: [],
        salaryMin: annual(j.minSalary, j.salaryPeriod), salaryMax: annual(j.maxSalary, j.salaryPeriod), currency: j.currency || "",
        experienceLevel: level(j.title), description: desc, postedDaysAgo: daysAgo(Number(j.pubDate)),
        applicants: 0, logoColor: "#6366F1", isFeatured: false, externalId: "himalayas:" + j.guid,
        sourceName: "Himalayas", applicationUrl: url, expiresAt: expiry ? new Date(expiry * 1000) : null });
    }
    if (!rows.length) break;
  }
  return out;
}

async function adzuna(p: JobPreferences): Promise<Posting[]> {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  const country = p.country && p.country !== "All" ? p.country : "";
  const code = countries[country];
  if (!id || !key || !code) return [];
  const params = new URLSearchParams({ app_id: id, app_key: key, results_per_page: "50", content_type: "application/json" });
  if (p.role && p.role !== "All") params.set("what", roleQuery(p.role));
  else if (p.query) params.set("what", p.query);
  if (p.city && p.city !== "All") params.set("where", p.city);
  if (p.type === "Full-time") params.set("full_time", "1");
  if (p.type === "Part-time") params.set("part_time", "1");
  if (p.type === "Contract") params.set("contract_only", "1");
  const res = await fetch("https://api.adzuna.com/v1/api/jobs/" + code + "/search/1?" + params, { signal: AbortSignal.timeout(9000), cache: "no-store" });
  if (!res.ok) throw Error("Adzuna unavailable");
  const data = await res.json(), out: Posting[] = [];
  for (const j of (data.results || []) as any[]) {
    const url = safeUrl(j.redirect_url), title = clean(j.title);
    const type = listingType(title, /\b(intern|internship)\b/i.test(title) ? "Internship" : j.contract_time === "full_time" ? "Full-time" : j.contract_time === "part_time" ? "Part-time" : j.contract_type === "contract" ? "Contract" : j.contract_type === "permanent" ? "Full-time" : undefined);
    const desc = clean(j.description).slice(0, 12000);
    const workplace = /\bhybrid\b/i.test(title + " " + desc) ? "Hybrid" : /\b(remote|work from home)\b/i.test(title + " " + desc) ? "Remote" : /\b(on.site|in.office|onsite)\b/i.test(title + " " + desc) ? "On-site" : "Unspecified";
    if (!j.id || !url || !type) continue;
    const city = workplace === "Remote" ? "Remote" : (j.location?.area || []).at(-1) || "Unspecified";
    out.push({ title, company: clean(j.company?.display_name) || "Employer", country, city, type, workplace,
      requiredSkills: extractSkills(desc), preferredSkills: [], salaryMin: Number(j.salary_min) || null, salaryMax: Number(j.salary_max) || null,
      currency: "", experienceLevel: level(title), description: desc, postedDaysAgo: Math.max(0, Math.floor((Date.now()-Date.parse(j.created))/86400000)) || 0,
      applicants: 0, logoColor: "#6366F1", isFeatured: false, externalId: "adzuna:" + j.id, sourceName: "Adzuna", applicationUrl: url, expiresAt: null });
  }
  return out;
}

export async function searchLiveJobs(p: JobPreferences) {
  await dbReady;
  const tasks: Promise<Posting[]>[] = [];
  const names: string[] = [];
  const queue = (name: string, task: Promise<Posting[]>) => { names.push(name); tasks.push(task); };
  if (!p.workplace || p.workplace === "All" || p.workplace === "Remote") {
    if (!p.city || p.city === "All" || p.city.toLowerCase() === "remote") queue("Himalayas", himalayas(p));
  }
  if ((!p.country || p.country === "All" || p.country === "India") && (!p.workplace || p.workplace === "All" || p.workplace === "On-site" || p.workplace === "Hybrid" || p.workplace === "Remote")) queue("Youth4work", youth4work(p));
  if ((!p.workplace || p.workplace === "All" || p.workplace === "Remote") && (!p.city || p.city === "All" || p.city.toLowerCase() === "remote")) queue("Remotive", remotive(p));
  for (const source of ["Greenhouse", "Lever", "Arbeitnow"] as const) {
    queue(source, publicCareerJobs(source, p));
  }
  if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) queue("Adzuna", adzuna(p));
  const results = await Promise.allSettled(tasks);
  results.forEach((r, i) => {
    if (r.status === "rejected") console.warn("Job feed unavailable:", names[i], r.reason instanceof Error ? r.reason.message : "Request failed", r.reason?.cause?.code || "");
  });
  const sourceStatus = results.map((r,i) => ({
    source: names[i], status: r.status === "rejected" ? "unavailable" : "checked",
    count: r.status === "fulfilled" ? r.value.filter(j => {
      const remoteCity = p.city?.toLowerCase() === "remote";
      return (!remoteCity || j.workplace === "Remote") && matchesPreferences(j,{ ...p, city: remoteCity ? undefined : p.city }) &&
        matchesRole(j.title,p.role || "") && matchesSearch([j.title,j.company,j.description,...j.requiredSkills].join(" "),p.query);
    }).length : 0
  }));
  const failed = results.filter(r => r.status === "rejected").length;
  const rows = results.flatMap(r => r.status === "fulfilled" ? r.value : []).filter(j => {
    const remoteCity = p.city?.toLowerCase() === "remote";
    if (remoteCity && j.workplace !== "Remote") return false;
    const prefs = { ...p, city: remoteCity ? undefined : p.city };
    return matchesPreferences(j, prefs) && matchesRole(j.title, p.role || "") &&
      matchesSearch([j.title,j.company,j.description,...j.requiredSkills].join(" "),p.query);
  });
  const stored = [];
  const unique = new Map<string, Posting>();
  for (const row of rows) {
    const key = [row.title, row.company, row.city, row.type, row.workplace].map(v => v.toLowerCase().replace(/[^a-z0-9]/g, "")).join("|");
    if (!unique.has(key)) unique.set(key, row);
  }
  const rowsToSave = Array.from(unique.values());
  const excluded = (name: string) => sql.raw('excluded."' + name + '"');
  for (let i = 0; i < rowsToSave.length; i += 50) {
    const saved = await db.insert(jobs).values(rowsToSave.slice(i, i + 50)).onConflictDoUpdate({
      target: jobs.externalId,
      set: {
        title: excluded("title"), company: excluded("company"), country: excluded("country"),
        city: excluded("city"), type: excluded("type"), workplace: excluded("workplace"),
        requiredSkills: excluded("required_skills"), preferredSkills: excluded("preferred_skills"),
        salaryMin: excluded("salary_min"), salaryMax: excluded("salary_max"), currency: excluded("currency"),
        experienceLevel: excluded("experience_level"), description: excluded("description"),
        postedDaysAgo: excluded("posted_days_ago"), applicants: excluded("applicants"),
        logoColor: excluded("logo_color"), isFeatured: excluded("is_featured"),
        sourceName: excluded("source_name"), applicationUrl: excluded("application_url"), expiresAt: excluded("expires_at"),
      },
    }).returning();
    stored.push(...saved);
  }
  const saved = await db.select({ jobId: savedJobs.jobId }).from(savedJobs);
  const savedIds = new Set(saved.map(s => s.jobId));
  const message = !stored.length ? (failed ? "Some sources could not be reached. Retry or broaden your filters." : "No listings matched these filters. Try a broader role or location.") :
    failed ? "Some sources were unavailable. Results may be incomplete." : "Listings are filtered by your preferences. Check the original posting for details.";
  return { jobs: stored.map(j => ({ ...j, isSaved: savedIds.has(j.id) })), message, sourceStatus };
}
