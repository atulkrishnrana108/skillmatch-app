
import type { Job } from "@/components/JobCard";
import type { ResumeDraft } from "./resume-builder";

export type ApplicationStatus = "Interested" | "Applied" | "Interview" | "Offer" | "Rejected" | "Withdrawn";
export const STATUSES: ApplicationStatus[] = ["Interested","Applied","Interview","Offer","Rejected","Withdrawn"];
export type Application = { job: Job; status: ApplicationStatus; deadline: string; interview: string; notes: string; updated: string };
export type Alert = { sector?: string; level?: string; id: string; query: string; country: string; city: string; types: string[]; workplace: string; seen: string[]; lastChecked: string; newJobs: Job[]; error?: string };
export type Version = { id: string; name: string; draft: ResumeDraft; created: string };
export type Portfolio = { name: string; headline: string; bio: string; projects: string; certificates: string; links: string };
export type Workspace = { practice?: {question:string; answer:string; date:string}[]; roadmap?: {skill:string; done:boolean}[]; selectedJob?: Job; applications: Application[]; alerts: Alert[]; versions: Version[]; portfolio: Portfolio };
const KEY = "skillmatch-career-workspace-v1";
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
export const emptyWorkspace = (): Workspace => ({applications:[],alerts:[],versions:[],portfolio:{name:"",headline:"",bio:"",projects:"",certificates:"",links:""}});
export function readWorkspace(): Workspace {
  if (typeof window === "undefined") return emptyWorkspace();
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!v || !Array.isArray(v.applications) || !Array.isArray(v.alerts) || !Array.isArray(v.versions)) return emptyWorkspace();
    return {...emptyWorkspace(),...v};
  } catch { return emptyWorkspace(); }
}
export function updateWorkspace(fn: (w: Workspace) => Workspace) {
  const next = fn(readWorkspace());
  localStorage.setItem(KEY,JSON.stringify(next));
  window.dispatchEvent(new Event("skillmatch-workspace"));
  return next;
}
export function trackJob(job: Job) {
  updateWorkspace(w => w.applications.some(a => a.job.id === job.id) ? w : {...w, applications:[{job,status:"Interested",deadline:"",interview:"",notes:"",updated:new Date().toISOString()},...w.applications]});
}
export function saveVersion(name: string, draft: ResumeDraft) {
  updateWorkspace(w => ({...w,versions:[{id:uid(),name:name.trim() || "Resume version",draft:JSON.parse(JSON.stringify(draft)),created:new Date().toISOString()},...w.versions]}));
}
export function alertParams(a: Pick<Alert,"query"|"country"|"city"|"workplace">, type?: string) {
  const p = new URLSearchParams();
  for (const [key,value] of Object.entries({q:a.query,country:a.country,city:a.city,workplace:a.workplace,type})) if (value && value !== "All") p.set(key,value);
  return p;
}
export async function checkAlert(a: Alert): Promise<Alert> {
  const responses = await Promise.all((a.types.length ? a.types : ["All"]).map(async t => {
    const r = await fetch("/api/live-jobs?" + alertParams(a,t));
    if (!r.ok) throw Error("Listings could not be loaded.");
    return r.json();
  }));
  const { inSector } = await import("./job-preferences");
  const jobs: Job[] = responses.flatMap(r => r.jobs || []).filter((j: Job) =>
    inSector([j.title,j.company,j.description,...j.requiredSkills].join(" "),a.sector || "All") &&
    (!a.level || a.level === "All" || j.experienceLevel === a.level || (a.level === "Entry" && j.experienceLevel === "Junior")));
  const unavailable = responses.some(r => r.sourceStatus?.some((s: {status:string}) => s.status === "unavailable"));
  const unique = Array.from(new Map(jobs.map(j => [j.id,j])).values());
  const seen = new Set(a.seen);
  // First check establishes a baseline. Subsequent checks surface new listings.
  const fresh = a.lastChecked ? unique.filter(j => !seen.has(j.id)) : [];
  return {...a,seen:Array.from(new Set([...a.seen,...unique.map(j => j.id)])).slice(-3000),
    newJobs:Array.from(new Map([...fresh,...a.newJobs].map(j => [j.id,j])).values()).slice(0,100),
    lastChecked:new Date().toISOString(),error:unavailable ? "Some sources were unavailable. Results may be incomplete." : undefined};
}
export function listingWarnings(description: string): string[] {
  const out: string[] = [];
  if (/\b(?:pay|payment|fee|deposit|purchase)\b.{0,65}\b(?:to apply|registration|training|equipment|processing|upfront|advance|joining)\b|\b(?:registration|joining|processing|training|upfront)\s+(?:fee|payment|deposit)\b/i.test(description))
    out.push("The description mentions a fee or payment. Confirm the terms with the employer before paying.");
  if (/\b(?:guaranteed (?:job|income|earnings)|earn .* per day with no experience|no interview required)\b/i.test(description))
    out.push("The description makes an unusually strong promise. Verify the role independently.");
  if (!description || description.length < 80) out.push("Limited description available. Check the original posting for details.");
  return out;
}
export function interviewQuestions(title: string, skills: string[]) {
  return [
    "Tell me about yourself and why you are interested in " + (title || "this role") + ".",
    ...skills.slice(0,5).map(s => "Describe a project or situation where you used " + s + ". What was the outcome?"),
    "Describe a challenge you faced and how you handled it.",
    "What questions would you ask the team about this role?"
  ];
}
export function answerFeedback(answer: string) {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const result = /\b(result|outcome|improved|reduced|increased|achieved|learned|saved|delivered)\b|\d+%/i.test(answer);
  const action = /\b(I|we)\s+(built|led|created|analyzed|implemented|designed|worked|made|used|solved|developed)\b/i.test(answer);
  return [words < 35 ? "Add enough context to explain the situation and your contribution." : "Your answer has enough detail to start reviewing.",
    action ? "Your own action is visible." : "Describe the specific action you took.",
    result ? "An outcome is mentioned. Add evidence if available." : "Finish with the result or what you learned."];
}
export function coverLetter(name: string, title: string, company: string, skills: string[], evidence: string) {
  return "Dear " + (company ? company + " hiring team" : "Hiring team") + ",\n\nI am applying for the " + (title || "selected") + " role." +
    (skills.length ? " My resume includes experience with " + skills.slice(0,4).join(", ") + "." : "") +
    (evidence.trim() ? "\n\n" + evidence.trim() : "\n\n[Add a relevant project or achievement and its outcome.]") +
    "\n\nThank you for considering my application. I would welcome the opportunity to discuss my fit for this role.\n\nSincerely,\n" + (name || "[Your name]");
}
export function downloadText(name: string, value: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([value],{type}));
  const a = document.createElement("a"); a.href=url; a.download=name; a.click(); setTimeout(() => URL.revokeObjectURL(url),30000);
}

export function selectCareerJob(job: Job) {
  updateWorkspace(w => ({...w,selectedJob:job}));
}

export function improvementTips(text: string, desired: string[]) {
  const tips: {title:string; action:string}[] = [];
  if (!/\b(summary|profile|objective)\b/i.test(text)) tips.push({title:"Add a short summary",action:"Write 2–3 lines naming your target role and relevant strengths."});
  if (!/\b\d+(?:%|\s+(?:users|clients|projects|hours|students))/.test(text)) tips.push({title:"Show outcomes",action:"Where accurate, replace a duty with an action and result. Example: Organized weekly reports for [number] clients."});
  if (!/\b(projects?|experience|employment)\b/i.test(text)) tips.push({title:"Add evidence",action:"Include a project, internship or volunteer example describing your contribution."});
  const missing = desired.filter(s => !text.toLowerCase().includes(s.toLowerCase()));
  if (missing.length) tips.push({title:"Review role requirements",action:"No exact mention of: "+missing.join(", ")+". Add evidence only if you have it."});
  if (!tips.length) tips.push({title:"Review clarity",action:"Check dates, spelling and whether each bullet describes your own contribution."});
  return tips;
}
export function learningSteps(skill: string) {
  return ["Review the fundamentals of "+skill+" using a trusted learning resource.",
    "Complete a small exercise using "+skill+" and record your approach.",
    "Build a project that uses "+skill+" and document the result.",
    "Review the project and add truthful evidence to your resume."];
}
