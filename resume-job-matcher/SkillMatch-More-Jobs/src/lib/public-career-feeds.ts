import { db } from "@/db";
import { jobFeedCache } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CITIES_BY_COUNTRY } from "@/lib/matching";
import { extractSkills } from "@/lib/skills";
import { listingType, matchesPreferences, matchesRole, matchesSearch, type JobPreferences } from "@/lib/job-preferences";
import type { Posting } from "@/lib/live-jobs";

type Board = { token: string; company: string };
// Public employer career boards. Each token belongs to a specific employer.
const greenhouseBoards: Board[] = [
  { token: "karya", company: "Karya" },
  { token: "quince", company: "Quince" },
  { token: "instawork", company: "Instawork" },
  { token: "definitivehcindia", company: "Definitive Healthcare" },
];
const leverBoards: Board[] = [{ token: "saviynt", company: "Saviynt" }];

type PublicRow = {
  id: string | number; title: string; company: string; location: string;
  link: string; description: string; type: string; workplace: string; date: string;
};
const plain = (value: unknown) => String(value || "").replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
function link(value: unknown) {
  try { const u = new URL(String(value)); return /^https?:$/.test(u.protocol) ? u.href : ""; }
  catch { return ""; }
}
function employment(value: string, title: string) {
  const s = value.toLowerCase().replace(/[-_]/g, " ");
  const type = /intern/.test(s) ? "Internship" : /part time/.test(s) ? "Part-time" :
    /full time|permanent/.test(s) ? "Full-time" : /contract/.test(s) ? "Contract" :
    /freelance/.test(s) ? "Freelance" : undefined;
  return listingType(title, type || (/\b(intern|internship)\b/i.test(title) ? "Internship" : undefined)) || "Unspecified";
}
function workplace(value: string) {
  return /\bhybrid\b/i.test(value) ? "Hybrid" : /\b(remote|work from home)\b/i.test(value) ? "Remote" :
    /\b(on.site|in.office)\b/i.test(value) ? "On-site" : "Unspecified";
}
function locationInfo(location: string, arrangement: string, p: JobPreferences) {
  const aliases: Record<string, string[]> = {
    Bangalore: ["bengaluru", "bangalore"], Delhi: ["new delhi", "delhi"],
    Gurugram: ["gurugram", "gurgaon"],
  };
  const lower = location.toLowerCase();
  const found: { country: string; city: string }[] = [];
  const knownCities = { ...CITIES_BY_COUNTRY, India: [...(CITIES_BY_COUNTRY.India || []), "Noida", "Gurugram", "Kolkata", "Ahmedabad", "Kochi", "Indore", "Chandigarh"] };
  for (const [country, cities] of Object.entries(knownCities)) {
    if (country === "Remote") continue;
    for (const city of cities) {
      if (city === "Remote") continue;
      if ((aliases[city] || [city.toLowerCase()]).some(name => lower.includes(name))) found.push({ country, city });
    }
  }
  const selected = found.find(x => (!p.country || p.country === "All" || x.country === p.country) &&
    (!p.city || p.city === "All" || p.city.toLowerCase() === "remote" || x.city.toLowerCase() === p.city.toLowerCase())) || found[0];
  const namedCountry = Object.keys(CITIES_BY_COUNTRY).find(c => c !== "Remote" && lower.includes(c.toLowerCase()));
  const country = selected?.country || namedCountry || (/\b(worldwide|global)\b/i.test(location) ? "Worldwide" : "Unspecified");
  return { country, city: arrangement === "Remote" ? "Remote" : selected?.city || "Unspecified" };
}

const pending = new Map<string, Promise<PublicRow[]>>();
async function cachedRows(key: string, load: () => Promise<PublicRow[]>): Promise<PublicRow[]> {
  const current = pending.get(key);
  if (current) return current;
  const task = (async () => {
    const [cache] = await db.select().from(jobFeedCache).where(eq(jobFeedCache.name, key)).limit(1);
    if (cache && Date.now() - cache.fetchedAt.getTime() < 12 * 60 * 60 * 1000) return cache.payload as PublicRow[];
    const payload = await load();
    const fetchedAt = new Date();
    await db.insert(jobFeedCache).values({ name: key, payload, fetchedAt }).onConflictDoUpdate({
      target: jobFeedCache.name, set: { payload, fetchedAt },
    });
    return payload;
  })();
  pending.set(key, task);
  try { return await task; } finally { pending.delete(key); }
}
async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
  if (!response.ok) throw Error("Public career feed unavailable (" + response.status + ")");
  return response.json();
}
async function greenhouse(board: Board): Promise<PublicRow[]> {
  const data = await getJson("https://boards-api.greenhouse.io/v1/boards/" + board.token + "/jobs?content=true") as {
    jobs?: { id: number; title: string; location?: { name?: string }; absolute_url: string; content?: string; updated_at?: string }[];
  };
  if (!Array.isArray(data.jobs)) throw Error("Invalid Greenhouse response");
  return data.jobs.map(j => ({
    id: j.id, title: plain(j.title), company: board.company, location: plain(j.location?.name),
    link: link(j.absolute_url), description: plain(j.content).slice(0, 8000), type: "",
    workplace: "", date: "",
  }));
}
async function lever(board: Board): Promise<PublicRow[]> {
  const data = await getJson("https://api.lever.co/v0/postings/" + board.token + "?mode=json") as {
    id: string; text: string; hostedUrl: string; descriptionPlain?: string; description?: string;
    categories?: { location?: string; commitment?: string }; workplaceType?: string; createdAt?: number;
  }[];
  if (!Array.isArray(data)) throw Error("Invalid Lever response");
  return data.map(j => ({
    id: j.id, title: plain(j.text), company: board.company, location: plain(j.categories?.location),
    link: link(j.hostedUrl), description: plain(j.descriptionPlain || j.description).slice(0, 8000),
    type: plain(j.categories?.commitment), workplace: plain(j.workplaceType),
    date: j.createdAt ? new Date(j.createdAt).toISOString() : "",
  }));
}
async function arbeitnow(): Promise<PublicRow[]> {
  const data = await getJson("https://www.arbeitnow.com/api/job-board-api") as {
    data?: { slug: string; title: string; company_name: string; location: string; url: string;
      description: string; remote?: boolean; job_types?: string[]; created_at?: number }[];
  };
  if (!Array.isArray(data.data)) throw Error("Invalid Arbeitnow response");
  return data.data.map(j => ({
    id: j.slug, title: plain(j.title), company: plain(j.company_name), location: plain(j.location),
    link: link(j.url), description: plain(j.description).slice(0, 8000), type: (j.job_types || []).join(" "),
    workplace: j.remote ? "Remote" : "", date: j.created_at ? new Date(j.created_at * 1000).toISOString() : "",
  }));
}
function toPostings(rows: PublicRow[], source: string, prefix: string, p: JobPreferences): Posting[] {
  const out: Posting[] = [];
  for (const j of rows) {
    if (!j.id || !j.title || !j.link) continue;
    const arrangement = workplace(j.workplace || j.location + (/[\[(]remote[\])]/i.test(j.title) ? " Remote" : ""));
    const loc = locationInfo(j.location, arrangement, p);
    const explicitType = j.type || (j.description.match(/\b(?:employment|job|work) type\s*[:\-]\s*(full.time|part.time|contract|internship|freelance)\b/i)?.[1] || "");
    const type = employment(explicitType, j.title);
    const desc = j.description;
    if (!matchesPreferences({ type, workplace: arrangement, ...loc }, { ...p, city: p.city?.toLowerCase() === "remote" ? "Remote" : p.city }) ||
      !matchesRole(j.title, p.role || "") || !matchesSearch(j.title + " " + j.company + " " + desc, p.query)) continue;
    const time = Date.parse(j.date);
    out.push({
      title: j.title, company: j.company || "Employer", ...loc, type, workplace: arrangement,
      requiredSkills: extractSkills(desc), preferredSkills: [], salaryMin: null, salaryMax: null, currency: "",
      experienceLevel: /\b(senior|lead|principal|staff)\b/i.test(j.title) ? "Senior" :
        /\b(intern|internship|junior|graduate|trainee|entry)\b/i.test(j.title) ? "Junior" : "Unspecified",
      description: desc, postedDaysAgo: Number.isFinite(time) ? Math.max(0, Math.floor((Date.now() - time) / 86400000)) : -1,
      applicants: 0, logoColor: "#4F46E5", isFeatured: false, externalId: prefix + ":" + j.id,
      sourceName: source, applicationUrl: j.link, expiresAt: null,
    });
    if (out.length >= 40) break;
  }
  return out;
}
export async function publicCareerJobs(source: "Greenhouse" | "Lever" | "Arbeitnow", p: JobPreferences): Promise<Posting[]> {
  if (source === "Arbeitnow") {
    const rows = await cachedRows("arbeitnow:board", arbeitnow);
    return toPostings(rows, source, "arbeitnow", p);
  }
  const boards = source === "Greenhouse" ? greenhouseBoards : leverBoards;
  const results = await Promise.allSettled(boards.map(async board => {
    const prefix = source.toLowerCase() + ":" + board.token;
    const rows = await cachedRows(prefix, () => source === "Greenhouse" ? greenhouse(board) : lever(board));
    return toPostings(rows, source, prefix, p);
  }));
  if (results.every(r => r.status === "rejected")) throw Error(source + " unavailable");
  return results.flatMap(r => r.status === "fulfilled" ? r.value : []);
}
