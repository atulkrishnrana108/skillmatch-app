export type JobPreferences = { role?: string | null; query?: string | null; country?: string | null; city?: string | null; type?: string | null; workplace?: string | null };
const selected = (v?: string | null) => !!v && v !== "All";
export function matchesPreferences(job: { type: string; workplace: string; country: string; city: string }, p: JobPreferences) {
  const same = (wanted: string | null | undefined, actual: string) => !selected(wanted) || wanted!.trim().toLowerCase() === (actual || "").trim().toLowerCase();
  return same(p.type, job.type) && same(p.workplace, job.workplace) && same(p.country, job.country) && same(p.city, job.city);
}
export function roleQuery(role: string) {
  return role === "AI/ML Student" ? "machine learning" : role.replace(/\s*\(.*?\)\s*/g, " ").trim();
}
export function matchesRole(title: string, role: string) {
  if (!role || role === "All") return true;
  if (role === "AI/ML Student") return /\b(ai|ml|machine learning|data science|data scientist|data analyst|artificial intelligence)\b/i.test(title);
  const stop = new Set(["junior","senior","associate","intern","internship","trainee","graduate","entry","level","lead","the","and","of","a"]);
  const words = (s: string) => (s.toLowerCase().replace(/front[ -]end/g, "frontend").replace(/back[ -]end/g, "backend").replace(/full[ -]stack/g, "fullstack").match(/[a-z0-9]+/g) || []).filter(w => !stop.has(w)).map(w => {
    const aliases: Record<string,string> = { engineer: "developer", developer: "developer", accountant: "accounting", nursing: "nurse", teacher: "teaching", financial: "finance", scientist: "science", recruiter: "recruiting" };
    if (aliases[w]) return aliases[w];
    return w.length > 4 && w.endsWith("s") ? w.slice(0,-1) : w;
  });
  const wanted = words(roleQuery(role)), actual = new Set(words(title));
  if (wanted.length > 1 && wanted.includes("developer") && /\b(intern|internship|trainee)\b/i.test(title)) {
    return wanted.filter(w => w !== "developer").every(w => actual.has(w));
  }
  return wanted.length > 0 && wanted.every(w => actual.has(w));
}

export function matchesSearch(text: string, query?: string | null) {
  if (!query?.trim()) return true;
  const normalize = (s: string) => s.toLowerCase().replace(/\bfinancial\b/g,"finance").replace(/\baccounting\b|\baccountant\b/g,"account").replace(/\beditors?\b|\bediting\b/g,"edit").replace(/[^a-z0-9]+/g," ");
  const haystack = normalize(text);
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return terms.every(term => haystack.includes(term));
}

// Classify only when the listing explicitly identifies the arrangement.
export function listingType(title: string, fallback?: string): string | undefined {
  if (/\b(apprentice|apprenticeship)\b/i.test(title)) return "Apprenticeship";
  if (/\b(temporary|temp role|fixed.term)\b/i.test(title)) return "Temporary";
  if (/\b(freelance|freelancer)\b/i.test(title)) return "Freelance";
  return fallback;
}
export const SECTORS: Record<string,string[]> = {
  "Technology":["software","developer","technology","engineering","data","IT"],
  "Finance":["finance","financial","account","audit","bank","tax"],
  "Healthcare":["health","medical","nurse","clinical","pharma","hospital"],
  "Design":["design","UX","UI","creative","visual"],
  "Marketing":["marketing","brand","SEO","content","advertising"],
  "Education":["teacher","education","tutor","teaching","learning"],
  "Sales":["sales","business development","account executive"],
  "Operations":["operations","logistics","supply chain","administration"],
  "Legal":["legal","law","paralegal"],
  "Science":["research","scientist","laboratory","biology"],
  "Hospitality":["hospitality","hotel","restaurant","chef"],
  "Other":[]
};
export function inSector(text: string, sector: string) {
  const words = SECTORS[sector];
  const lower = text.toLowerCase();
  const tokens = new Set(lower.split(/[^a-z0-9]+/));
  return !words?.length || words.some(w => w.length <= 3 ? tokens.has(w.toLowerCase()) : lower.includes(w.toLowerCase()));
}
