import { draftToText, type ResumeDraft } from "./resume-builder";
export type ResumeBlock = { title: string; subtitle: string; body: string; link?: string };
export type ResumeSection = { heading: string; blocks: ResumeBlock[] };
export function resumeLayout(d: ResumeDraft): ResumeSection[] {
  const sections: ResumeSection[] = [
    { heading: "Summary", blocks: d.summary.trim() ? [{ title: "", subtitle: "", body: d.summary }] : [] },
    { heading: "Skills", blocks: d.skills.trim() ? [{ title: "", subtitle: "", body: d.skills }] : [] },
    { heading: "Education", blocks: d.education.map(e => ({ title: e.course || e.school, subtitle: [e.course ? e.school : "",e.period,e.showGrade ? e.grade : ""].filter(Boolean).join(" · "), body: "" })) },
    { heading: "Projects", blocks: d.projects.map(e => ({ title: e.title, subtitle: "", body: e.details, link: e.link })) },
    { heading: "Experience", blocks: d.experience.map(e => ({ title: e.role || e.organization, subtitle: [e.role ? e.organization : "",e.period].filter(Boolean).join(" · "), body: e.details })) },
    { heading: "Certifications", blocks: d.certificates.map(e => ({ title: e.title, subtitle: [e.issuer,e.date].filter(Boolean).join(" · "), body: "", link: e.reference })) },
  ];
  return sections.map(s => ({ ...s, blocks: s.blocks.filter(b => b.title.trim() || b.subtitle.trim() || b.body.trim() || b.link?.trim()) })).filter(s => s.blocks.length);
}
export const resumeContact = (d: ResumeDraft) => [d.email,d.phone,d.location,d.links].filter(Boolean).join(" | ");
export function needsPrintFonts(d: ResumeDraft) {
  const text = draftToText(d);
  return /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20cf]/u.test(text);
}
