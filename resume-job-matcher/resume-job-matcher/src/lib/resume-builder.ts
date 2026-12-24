import { resumeSections, extractProjectTitles } from "./resume-extraction";

export type EducationEntry = { id: string; school: string; course: string; period: string; grade: string; showGrade: boolean };
export type ProjectEntry = { id: string; title: string; details: string; link: string };
export type ExperienceEntry = { id: string; role: string; organization: string; period: string; details: string };
export type CertificateEntry = { id: string; title: string; issuer: string; date: string; reference: string };
export type ResumeDraft = {
  version: 1; name: string; headline: string; email: string; phone: string; location: string; links: string;
  summary: string; skills: string; education: EducationEntry[]; projects: ProjectEntry[];
  experience: ExperienceEntry[]; certificates: CertificateEntry[];
};
export const entryId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const emptyEducation = (): EducationEntry => ({ id: entryId(), school: "", course: "", period: "", grade: "", showGrade: false });
export const emptyProject = (): ProjectEntry => ({ id: entryId(), title: "", details: "", link: "" });
export const emptyExperience = (): ExperienceEntry => ({ id: entryId(), role: "", organization: "", period: "", details: "" });
export const emptyCertificate = (): CertificateEntry => ({ id: entryId(), title: "", issuer: "", date: "", reference: "" });
export const emptyDraft = (): ResumeDraft => ({ version: 1, name: "", headline: "", email: "", phone: "", location: "", links: "",
  summary: "", skills: "", education: [], projects: [], experience: [], certificates: [] });

const clean = (s: string) => s.trim().replace(/^[-*•]\s*/, "");
export function draftFromText(text: string): ResumeDraft {
  const d = emptyDraft(), lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  d.email = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] || "";
  d.phone = text.match(/(?:\+\d{1,3}[\s-]?)?(?:\d[\s-]?){9,12}\d/)?.[0]?.trim() || "";
  d.links = [...new Set(text.match(/(?:https?:\/\/|www\.)[^\s|,]+/gi) || [])].slice(0,4).join(" · ");
  const header = lines.slice(0, 6).filter(l => !/@|https?:|www\.|\d{5}/i.test(l));
  d.name = header.find(l => /^[\p{L}][\p{L} .'-]{2,55}$/u.test(l) && l.split(/\s+/).length >= 2 &&
    !/\b(student|developer|engineer|analyst|resume|curriculum|summary|profile|education|skills)\b/i.test(l)) || "";
  const sections = resumeSections(text);
  d.summary = sections.summary.map(clean).filter(Boolean).join(" ").slice(0,1500);
  d.skills = sections.skills.map(clean).filter(Boolean).join(", ").slice(0,1500);
  d.education = sections.education.map(clean).filter(Boolean).slice(0,6).map(s => ({ ...emptyEducation(), school: s }));
  const projects = text.match(/(?:^|\n)\s*(?:selected |personal |academic |key |relevant )?projects\s*[:：]?\s*\r?\n([\s\S]*?)(?=\n\s*(?:skills|education|experience|certifications|awards|languages)\s*[:：]?\s*(?:\r?\n|$)|$)/i)?.[1] || "";
  const blocks = (s: string) => s.split(/\r?\n\s*\r?\n/).map(b => b.split(/\r?\n/).map(clean).filter(Boolean)).filter(b => b.length);
  d.projects = blocks(projects).slice(0,10).map(b => ({ ...emptyProject(), title: b[0], details: b.slice(1).join("\n") }));
  if (!d.projects.length) d.projects = extractProjectTitles(text).map(title => ({ ...emptyProject(), title }));
  const work = sections.experience.map(clean).filter(Boolean);
  if (work.length) d.experience = [{ ...emptyExperience(), role: work[0], details: work.slice(1).join("\n") }];
  const certs = text.match(/(?:^|\n)\s*(?:certifications|certificates)\s*[:：]?\s*\r?\n([\s\S]*?)(?=\n\s*(?:skills|education|experience|projects|awards|languages)\s*[:：]?\s*(?:\r?\n|$)|$)/i)?.[1] || "";
  d.certificates = certs.split(/\r?\n/).map(clean).filter(Boolean).slice(0,12).map(title => ({ ...emptyCertificate(), title }));
  return d;
}

export function draftToText(d: ResumeDraft): string {
  const lines: string[] = [d.name, d.headline, [d.email,d.phone,d.location,d.links].filter(Boolean).join(" | ")];
  const section = (title: string, values: string[]) => { const v = values.map(s => s.trim()).filter(Boolean); if (v.length) lines.push("", title, ...v); };
  section("Summary", [d.summary]);
  section("Skills", [d.skills]);
  section("Education", d.education.map(e => [e.course,e.school,e.period,e.showGrade ? e.grade : ""].filter(Boolean).join(" | ")));
  section("Projects", d.projects.map(e => [e.title,e.details,e.link].filter(Boolean).join("\n")));
  section("Experience", d.experience.map(e => [[e.role,e.organization,e.period].filter(Boolean).join(" | "),e.details].filter(Boolean).join("\n")));
  section("Certifications", d.certificates.map(e => [e.title,e.issuer,e.date,e.reference].filter(Boolean).join(" | ")));
  return lines.filter((s,i) => s || i > 0).join("\n").trim();
}

// Accept only the expected fields in a saved draft, and assign fresh IDs on import.
export function readDraft(value: unknown): ResumeDraft | null {
  if (!value || typeof value !== "object" || (value as {version?: unknown}).version !== 1) return null;
  const v = value as Record<string, unknown>, d = emptyDraft();
  const str = (x: unknown) => typeof x === "string" ? x.slice(0,5000) : "";
  for (const k of ["name","headline","email","phone","location","links","summary","skills"] as const) d[k] = str(v[k]);
  const read = <T extends {id: string}>(items: unknown, make: () => T, keys: (keyof T)[]): T[] =>
    Array.isArray(items) ? items.slice(0,30).filter(x => x && typeof x === "object").map(x => {
      const row = make();
      for (const key of keys) {
        const current = row[key];
        if (typeof current === "boolean") row[key] = Boolean(x[key]) as T[keyof T];
        else if (typeof current === "string") row[key] = str(x[key]) as T[keyof T];
      }
      return row;
    }) : [];
  d.education = read(v.education, emptyEducation, ["school","course","period","grade","showGrade"]);
  d.projects = read(v.projects, emptyProject, ["title","details","link"]);
  d.experience = read(v.experience, emptyExperience, ["role","organization","period","details"]);
  d.certificates = read(v.certificates, emptyCertificate, ["title","issuer","date","reference"]);
  return d;
}

export function mergeDraft(current: ResumeDraft, incoming: ResumeDraft): ResumeDraft {
  const merge = <T extends {id: string}>(a: T[], b: T[]) => [...a, ...b].slice(0,30);
  return { ...current, name: current.name || incoming.name, headline: current.headline || incoming.headline,
    email: current.email || incoming.email, phone: current.phone || incoming.phone, location: current.location || incoming.location,
    links: current.links || incoming.links, summary: current.summary || incoming.summary, skills: current.skills || incoming.skills,
    education: merge(current.education,incoming.education), projects: merge(current.projects,incoming.projects),
    experience: merge(current.experience,incoming.experience), certificates: merge(current.certificates,incoming.certificates) };
}
