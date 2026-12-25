import { SKILL_TO_CATEGORY } from "./skills";
import { canonicalSkill, type SkillEvidence, type SkillEvidenceMap } from "./skill-evidence";

export type JobLike = {
  id: string;
  title: string;
  company: string;
  country: string;
  city: string;
  type: string;
  workplace: string;
  requiredSkills: string[];
  preferredSkills: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  experienceLevel: string;
  description: string;
  postedDaysAgo: number;
  applicants: number;
  logoColor: string;
  isFeatured: boolean;
};

export function computeMatch(userSkills: string[], job: JobLike, experienceYears: number, evidence: SkillEvidenceMap = {}) {
  const userSet = new Set(userSkills.map(canonicalSkill));
  const unique = (skills: string[]) => Array.from(new Map(skills.map(s => [canonicalSkill(s), s])).values());
  const required = unique(job.requiredSkills || []);
  const requiredKeys = new Set(required.map(canonicalSkill));
  const preferred = unique(job.preferredSkills || []).filter(s => !requiredKeys.has(canonicalSkill(s)));
  const direct = (s: string) => userSet.has(canonicalSkill(s));
  const related = (s: string): SkillEvidence | undefined => evidence[canonicalSkill(s)];
  const matchedRequired = required.filter(direct);
  const matchedPreferred = preferred.filter(direct);
  const relatedSkills = [...required, ...preferred].filter(s => !direct(s) && !!related(s)).map(s => ({...related(s)!, skill: s}));
  const missingRequired = required.filter(s => !direct(s) && !related(s));
  const missingPreferred = preferred.filter(s => !direct(s) && !related(s));
  const coverage = (list: string[]) => list.reduce((sum, s) => sum + (direct(s) ? 1 : related(s)?.weight || 0), 0) / (list.length || 1);
  const weight = (required.length ? 70 : 0) + (preferred.length ? 30 : 0);
  const requiredWeight = weight ? (required.length ? 70 : 0) / weight * 100 : 0;
  const preferredWeight = weight ? (preferred.length ? 30 : 0) / weight * 100 : 0;
  const requiredPoints = coverage(required) * requiredWeight;
  const preferredPoints = coverage(preferred) * preferredWeight;
  let base = requiredPoints + preferredPoints;

  // Experience bonus/penalty
  const levelMap: Record<string, number> = { Entry: 0, Junior: 1, Mid: 2, Senior: 4, Lead: 6, Staff: 8 };
  const needed = levelMap[job.experienceLevel] ?? 2;
  let experienceAdjustment = 0;
  const experienceKnown = Object.prototype.hasOwnProperty.call(levelMap, job.experienceLevel);
  if (weight && experienceKnown) {
    if (experienceYears >= needed) experienceAdjustment = 5;
    else if (experienceYears >= needed - 1) experienceAdjustment = 2;
    else experienceAdjustment = needed - experienceYears >= 3 ? -12 : -5;
  }
  base += experienceAdjustment;

  const matchScore = Math.max(0, Math.min(98, Math.round(base)));
  const comparison = [...required.map(skill => ({ skill, kind: "Required" as const })),
    ...preferred.map(skill => ({ skill, kind: "Preferred" as const }))].map(row => ({
      ...row, status: direct(row.skill) ? "Mentioned" as const : related(row.skill) ? "Related evidence" as const : "Not found" as const,
      evidence: direct(row.skill) ? "Listed in resume" : related(row.skill) ? related(row.skill)!.source + ": " + related(row.skill)!.phrase : "No evidence detected"
    }));
  const breakdown = { requiredPoints, requiredWeight, preferredPoints, preferredWeight, experienceAdjustment,
    experienceKnown, hasRequirements: weight > 0, comparison };

  // Category coverage
  const categories = new Set<string>();
  for (const s of matchedRequired) {
    const cat = SKILL_TO_CATEGORY[s];
    if (cat) categories.add(cat);
  }

  return {
    matchScore, breakdown,
    matchedSkills: [...matchedRequired, ...matchedPreferred],
    relatedSkills,
    missingSkills: [...missingRequired, ...missingPreferred].slice(0, 12),
    missingRequired,
    categories: Array.from(categories),
  };
}

const roleTitles: Record<string, RegExp> = {
  "AI/ML Student": /\b(ai|ml|machine learning|data science|data scientist|data analyst|data analytics|applied scientist)\b/i,
  "Frontend Developer": /\b(front[ -]?end|react developer|web developer)\b/i,
  "Backend Developer": /\b(back[ -]?end|api developer|server developer)\b/i,
  "Full-Stack Developer": /\b(full[ -]?stack|software engineer)\b/i,
  "Mobile Developer": /\b(mobile|android|ios|react native|flutter)\b/i,
  "Data Analyst": /\b(data analyst|data analytics|business intelligence|reporting analyst)\b/i,
  "Data Scientist": /\b(data scien(?:tist|ce)|machine learning|applied scientist)\b/i,
  "UI/UX Designer": /\b(ui|ux|ui\/ux|product designer|user experience|user interface)\b/i,
  "DevOps Engineer": /\b(devops|platform engineer|site reliability)\b/i,
  "Product Manager": /\b(product manager|product owner)\b/i,
  "QA Engineer": /\b(qa|quality assurance|test engineer|tester)\b/i,
};

export function skillGapAnalysis(userSkills: string[], jobs: { job: JobLike; missingSkills: string[] }[], role = "", evidence: SkillEvidenceMap = {}) {
  const titlePattern = roleTitles[role];
  const relevant = titlePattern ? jobs.filter(({job}) => titlePattern.test(job.title)) : jobs.slice(0, 10);
  const junior = relevant.filter(({job}) => job.type === "Internship" || /^(entry|junior)$/i.test(job.experienceLevel || ""));
  const mid = relevant.filter(({job}) => /^mid$/i.test(job.experienceLevel || ""));
  const sample = titlePattern ? (junior.length ? junior : mid) : relevant;
  const known = new Set(userSkills.map(canonicalSkill));
  const freq = new Map<string, {skill: string; demand: number; requiredDemand: number}>();
  for (const {job} of sample) {
    const required = new Set((job.requiredSkills || []).map(canonicalSkill));
    const missing = [...(job.requiredSkills || []), ...(job.preferredSkills || [])];
    const seen = new Set<string>();
    for (const skill of missing) {
      const key = canonicalSkill(skill); if (known.has(key) || evidence[key] || seen.has(key)) continue; seen.add(key);
      if (role === "UI/UX Designer" && SKILL_TO_CATEGORY[skill] !== "Design" && !["A/B Testing"].includes(skill)) continue;
      if (role === "Frontend Developer" && !["Frontend", "Testing"].includes(SKILL_TO_CATEGORY[skill] || "")) continue;
      if (role === "Data Analyst" && !["Data", "Backend"].includes(SKILL_TO_CATEGORY[skill] || "")) continue;
      if (role === "Data Analyst" && SKILL_TO_CATEGORY[skill] === "Backend" && !["Python", "PostgreSQL", "MySQL"].includes(skill)) continue;
      const item = freq.get(key) || {skill, demand: 0, requiredDemand: 0};
      item.demand++; if (required.has(key)) item.requiredDemand++; freq.set(key, item);
    }
  }
  return Array.from(freq.values()).map(item => ({ ...item, category: SKILL_TO_CATEGORY[item.skill] || "General", sampleSize: sample.length,
    priority: item.requiredDemand >= 3 && item.requiredDemand / sample.length >= 0.6 ? "High" : item.requiredDemand >= 1 || item.demand >= 2 ? "Medium" : "Low"
  })).sort((a,b) => b.requiredDemand-a.requiredDemand || b.demand-a.demand || a.skill.localeCompare(b.skill)).slice(0,15);
}

export function preferenceScore(score: number, job: {country: string; city: string; type: string; workplace: string}, prefs: {country?: string | null; city?: string | null; type?: string | null; workplace?: string | null}) {
  return Math.min(98, score + (prefs.country && prefs.country !== "All" && job.country === prefs.country ? 4 : 0)
    + (prefs.city && prefs.city !== "All" && job.city === prefs.city ? 4 : 0)
    + (prefs.type && prefs.type !== "All" && job.type === prefs.type ? 3 : 0)
    + (prefs.workplace && prefs.workplace !== "All" && job.workplace === prefs.workplace ? 3 : 0));
}

export function getMatchLabel(score: number) {
  if (score >= 85) return { label: "Excellent Match", color: "emerald", desc: "You meet almost all requirements. Apply now!" };
  if (score >= 70) return { label: "Strong Match", color: "teal", desc: "Great fit — polish 1-2 skills and apply." };
  if (score >= 50) return { label: "Good Potential", color: "amber", desc: "Close! Add the missing skills below." };
  if (score >= 30) return { label: "Stretch Role", color: "orange", desc: "You'd need to upskill first." };
  return { label: "Skill Gap", color: "rose", desc: "Focus on fundamentals before applying." };
}

export const COUNTRIES = [
  "United States", "India", "United Kingdom", "Germany", "Canada", "Australia", "United Arab Emirates",
  "Singapore", "Netherlands", "France", "Japan", "Brazil", "Remote",
];

export const CITIES_BY_COUNTRY: Record<string, string[]> = {
  "United States": ["San Francisco", "New York", "Seattle", "Austin", "Boston", "Los Angeles", "Chicago", "Remote"],
  "India": ["Bangalore", "Hyderabad", "Mumbai", "Pune", "Delhi", "Chennai", "Remote"],
  "United Kingdom": ["London", "Manchester", "Edinburgh", "Remote"],
  "Germany": ["Berlin", "Munich", "Hamburg", "Remote"],
  "Canada": ["Toronto", "Vancouver", "Montreal", "Remote"],
  "Australia": ["Sydney", "Melbourne", "Brisbane", "Remote"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Remote"],
  "Singapore": ["Singapore", "Remote"],
  "Netherlands": ["Amsterdam", "Rotterdam", "Remote"],
  "France": ["Paris", "Lyon", "Remote"],
  "Japan": ["Tokyo", "Osaka", "Remote"],
  "Brazil": ["São Paulo", "Rio de Janeiro", "Remote"],
  "Remote": ["Remote"],
};

export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance", "Temporary", "Apprenticeship"];
export const WORKPLACES = ["Remote", "Hybrid", "On-site"];
export const EXPERIENCE_LEVELS = ["Entry", "Mid", "Senior", "Lead"];

export function recommendationRank(score: number, job: {title: string; type: string; experienceLevel: string | null}, role: string): number {
  if (role !== "AI/ML Student") return score;
  const relevant = /\b(ai|ml|machine learning|data science|data scientist|data analyst|data analytics|applied scientist)\b/i.test(job.title);
  const senior = /senior|lead|staff|principal/i.test(job.experienceLevel + " " + job.title);
  return score + (relevant ? 25 : 0) + (job.type === "Internship" ? 8 : 0) - (senior ? 35 : 0);
}

export function recommendationReason(job: {title: string; type: string; experienceLevel: string | null}, role: string): string {
  if (role !== "AI/ML Student") return "Ranked by match score.";
  const relevant = /\b(ai|ml|machine learning|data science|data scientist|data analyst|data analytics|applied scientist)\b/i.test(job.title);
  return relevant ? (job.type === "Internship" ? "Prioritized for AI/data relevance and internship level." : "Prioritized for AI/data relevance and match score.") : "Ranked by match score with AI/data relevance and experience level considered.";
}
