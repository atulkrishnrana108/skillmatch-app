"use client";
import { MapPin, Clock, Bookmark, BookmarkCheck, Building2, Users, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, ClipboardList, TriangleAlert } from "lucide-react";
import { listingWarnings, selectCareerJob, trackJob } from "@/lib/career-workspace";
import type { computeMatch } from "@/lib/matching";
export type MatchBreakdown = ReturnType<typeof computeMatch>["breakdown"];

export type Job = {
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
  isSaved?: boolean;
  sourceName?: string | null;
  applicationUrl?: string | null;
};

function formatSalary(min: number | null, max: number | null, currency: string) {
  if (!min && !max) return "Salary not disclosed";
  const fmt = (n: number) => {
    if (currency === "INR" && n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    if (currency === "JPY" && n >= 1000000) return `¥${(n / 1000000).toFixed(1)}M`;
    if (currency === "BRL" && n < 10000) return `R$${n.toLocaleString()}`;
    if (currency === "AED" && n < 100000) return `AED ${n.toLocaleString()}`;
    return `${currency} ${n.toLocaleString()}`;
  };
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  return fmt((min || max) as number);
}

export function MatchRing({ score, size = 56 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  const color = score >= 80 ? "#10B981" : score >= 65 ? "#14B8A6" : score >= 50 ? "#F59E0B" : score >= 35 ? "#F97316" : "#F43F5E";
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#E2E8F0" strokeWidth="5" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset} />
      </svg>
      <span className="absolute text-[13px] font-extrabold text-slate-900">{score}%</span>
    </div>
  );
}

export default function JobCard({ job, matchScore, matchedSkills, missingSkills, relatedSkills, breakdown, compact = false }: {
  job: Job;
  matchScore?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  relatedSkills?: { skill: string; source: string; phrase: string }[];
  breakdown?: MatchBreakdown;
  compact?: boolean;
}) {
  const [saved, setSaved] = useState(!!job.isSaved);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tracked, setTracked] = useState(false);

  async function toggleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    try {
      const res = await fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: job.id }) });
      const data = await res.json();
      setSaved(data.saved);
    } finally { setLoading(false); }
  }

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/5">
      {job.isFeatured && <span className="absolute right-0 top-0 rounded-bl-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Featured</span>}
      <div className="flex items-start gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white font-extrabold text-lg shadow" style={{ background: job.logoColor }}>
          {job.company.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-bold text-slate-900 group-hover:text-indigo-700">{job.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500"><Building2 className="h-3.5 w-3.5" /> {job.company} · <span className="font-semibold text-slate-700">{job.experienceLevel}</span></p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-600">
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {job.city}, {job.country}</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-slate-400" /> {job.type} · {job.workplace}</span>
            {!job.sourceName && <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" /> {job.applicants} applicants</span>}
          </div>
        </div>
        <button onClick={toggleSave} disabled={loading} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition ${saved ? "border-indigo-200 bg-indigo-50 text-indigo-600" : "border-slate-200 text-slate-400 hover:text-indigo-600"}`} title={saved ? "Saved" : "Save job"}>
          {saved ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
        </button>
      </div>

      <p className="mt-2 text-xs text-slate-500">{job.sourceName && ["Himalayas", "Youth4work", "Remotive"].includes(job.sourceName) ? <>Source · <a href={job.sourceName === "Himalayas" ? "https://himalayas.app" : job.applicationUrl || undefined} target="_blank" rel="noopener noreferrer" className="underline">{job.sourceName}</a></> : job.sourceName ? "Source · " + job.sourceName : "Sample listing"}</p>
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{job.description}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.requiredSkills.slice(0, 6).map(s => (
          <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">{s}</span>
        ))}
        {job.requiredSkills.length > 6 && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">+{job.requiredSkills.length - 6} more</span>}
      </div>

      {matchScore !== undefined && breakdown?.hasRequirements === false && <p className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">Insufficient skill requirements to estimate a match.</p>}
      {matchScore !== undefined && breakdown?.hasRequirements !== false && (
        <div className="mt-4 flex items-center gap-4 rounded-xl bg-slate-50 p-3">
          <MatchRing score={matchScore} size={52} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your match</p>
            <p className="text-sm font-bold text-slate-900">{matchScore >= 80 ? "Excellent fit — apply now!" : matchScore >= 60 ? "Strong fit — polish & apply" : matchScore >= 40 ? "Good potential — upskill a bit" : "Stretch — learn missing skills"}</p>
            {matchedSkills && matchedSkills.length > 0 && (
              <p className="mt-1 truncate text-xs text-emerald-700">✓ {matchedSkills.slice(0, 4).join(", ")}{matchedSkills.length > 4 ? ` +${matchedSkills.length - 4}` : ""}</p>
            )}
            {relatedSkills && relatedSkills.length > 0 && (
              <p className="mt-1 text-xs text-indigo-700">Related evidence: {relatedSkills.map(s => `${s.skill} (${s.source.toLowerCase()}: ${s.phrase})`).join("; ")}. Confirm depth.</p>
            )}
            {missingSkills && missingSkills.length > 0 && (
              <p className="truncate text-xs text-rose-600">Missing: {missingSkills.slice(0, 3).join(", ")}{missingSkills.length > 3 ? ` +${missingSkills.length - 3}` : ""}</p>
            )}
          </div>
        </div>
      )}

      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="mt-4 flex items-center gap-2 text-sm font-bold text-indigo-700">
        {expanded ? <ChevronUp size={17}/> : <ChevronDown size={17}/>} {expanded ? "Show less details" : "Show more details"}
      </button>
      {expanded && <div className="mt-3 space-y-4 rounded-2xl bg-slate-50 p-4 text-sm">
        <section><h4 className="font-extrabold">Job description</h4>
          <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{job.description || "Description unavailable. See the original listing."}</p>
          {job.sourceName === "Youth4work" && <p className="mt-1 text-xs text-slate-500">This source may provide only listed skills. Open the original posting for full details.</p>}
        </section>
        <section><h4 className="font-extrabold">Requirements</h4>
          <p className="mt-1 text-slate-600">Experience level · {job.experienceLevel || "Not specified"} · {job.type} · {job.workplace}</p>
          <p className="mt-1">Required / detected skills · {job.requiredSkills.join(", ") || "Not provided"}</p>
          <p className="mt-1">Preferred skills · {job.preferredSkills.join(", ") || "Not provided"}</p>
          <p className="mt-1 text-xs text-slate-500">Skills may be inferred from the listing. Confirm eligibility on the original posting.</p>
        </section>
        {breakdown && <section><h4 className="font-extrabold">Your skill comparison</h4>
          {breakdown.comparison.length ? <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-300"><th className="py-2">Skill</th><th>Type</th><th>Resume evidence</th></tr></thead>
            <tbody>{breakdown.comparison.map(r => <tr key={r.skill} className="border-b border-slate-200 align-top">
              <td className="py-2 pr-2 font-semibold">{r.skill}</td><td className="pr-2">{r.kind}</td>
              <td><span className={r.status === "Mentioned" ? "text-emerald-700" : r.status === "Not found" ? "text-rose-700" : "text-indigo-700"}>{r.status}</span><br/>{r.evidence}</td>
            </tr>)}</tbody></table></div> : <p className="mt-1">No skill requirements available for comparison.</p>}
          <p className="mt-2 text-xs text-slate-600">Not found means the resume has no detected evidence. Verify your actual skills before applying.</p>
          <h4 className="mt-3 font-extrabold">Score breakdown</h4>
          <p>Required skills · {Math.round(breakdown.requiredPoints)} / {Math.round(breakdown.requiredWeight)} points</p>
          <p>Preferred skills · {Math.round(breakdown.preferredPoints)} / {Math.round(breakdown.preferredWeight)} points</p>
          <p>Experience adjustment · {breakdown.experienceKnown ? (breakdown.experienceAdjustment > 0 ? "+" : "") + breakdown.experienceAdjustment : "Not available"}</p>
          <p className="mt-1 text-xs text-slate-500">Related evidence receives partial credit. Total is rounded and capped at 98. This estimate does not verify proficiency or hiring eligibility.</p>
        </section>}
        <p className="text-xs text-slate-600">Check the employer and terms on the original posting before sharing documents or paying. These checks cannot verify whether a listing is genuine.</p>
        {listingWarnings(job.description).map(w => <p key={w} className="flex gap-2 rounded-lg bg-amber-50 p-2 text-amber-900"><TriangleAlert size={16} className="shrink-0"/>{w}</p>)}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => { trackJob(job); setTracked(true); }} className="flex items-center gap-1 font-bold text-indigo-700"><ClipboardList size={16}/>{tracked ? "Added to tracker" : "Track application"}</button>
          <Link href="/career" onClick={() => selectCareerJob(job)} className="font-bold text-indigo-700">Career tools for this role →</Link>
        </div>
      </div>}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-sm font-extrabold text-slate-900">{formatSalary(job.salaryMin, job.salaryMax, job.currency)}{(job.salaryMin || job.salaryMax) && <span className="ml-1 text-xs font-medium text-slate-400">/yr</span>}</span>
        <span className="flex items-center gap-2">
          <span className="text-xs text-slate-400">{job.postedDaysAgo === 0 ? "Today" : `${job.postedDaysAgo}d ago`}</span>
          <a href={job.applicationUrl || "/jobs"} target={job.applicationUrl ? "_blank" : undefined} rel={job.applicationUrl ? "noopener noreferrer" : undefined} className="flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-600">{job.applicationUrl ? "Apply" : "View"} <ArrowUpRight className="h-3.5 w-3.5" /></a>
        </span>
      </div>
    </article>
  );
}
