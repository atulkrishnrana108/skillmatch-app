"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft, Trash2, Download, GraduationCap, Briefcase, FolderGit2, Target, TrendingUp, MapPin, Clock, Building2, CheckCircle2, AlertTriangle, Lightbulb, Route, Award, IndianRupee, FileCheck2, Mail, BarChart3, Copy, Check, XCircle, MessageCircle, Star } from "lucide-react";
import JobCard, { MatchRing, type Job, type MatchBreakdown } from "@/components/JobCard";
import { skillGapAnalysis, getMatchLabel, recommendationReason } from "@/lib/matching";
import { relatedSkillEvidence, type SkillEvidence } from "@/lib/skill-evidence";
import { candidateName } from "@/lib/report-pdf";
import { projectSuggestionsFor, SKILL_TO_CATEGORY, extractExperienceMonths } from "@/lib/skills";
import { ReportChat, ReportReviews } from "@/components/ReportTools";

type Analysis = {
  id: string;
  detectedRole: string;
  jobSearchMessage?: string | null;
  targetRole?: string | null;
  extractedSkills: string[];
  experienceYears: number;
  rawText?: string;
  education: string | null;
  projects: string[];
  atsScore: number;
  skillCount: number;
  targetCountry: string | null;
  targetCity: string | null;
  targetType: string | null;
  targetWorkplace: string | null;
  createdAt: string;
  fileName: string | null;
};

type Match = {
  id: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  relatedSkills?: SkillEvidence[];
  breakdown?: MatchBreakdown;
  job: Job;
};

export default function ResultsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState<"jobs" | "gaps" | "projects" | "insights" | "jd" | "chat" | "reviews">("jobs");
  const [filterCountry, setFilterCountry] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterWorkplace, setFilterWorkplace] = useState("All");
  const [insights, setInsights] = useState<any>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [salaryCountry, setSalaryCountry] = useState("United States");
  const [jdText, setJdText] = useState("");
  const [jdResult, setJdResult] = useState<any>(null);
  const [jdLoading, setJdLoading] = useState(false);
  const [copiedCL, setCopiedCL] = useState(false);
  const [visibleJobs, setVisibleJobs] = useState(6);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#reviews") { setTab("reviews"); setMoreOpen(true); }
    };
    queueMicrotask(syncHash);
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    fetch(`/api/analyses/${id}`).then(r => r.json()).then(d => {
      if (d.error) { setAnalysis(null); setLoading(false); return; }
      setAnalysis(d.analysis);
      setMatches(d.matches || []);
      if (d.analysis?.targetCountry) setSalaryCountry(d.analysis.targetCountry);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  async function loadInsights(country?: string) {
    setInsightsLoading(true);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: id, country: country || salaryCountry }),
      });
      const data = await res.json();
      setInsights(data);
    } finally { setInsightsLoading(false); }
  }

  useEffect(() => {
    if (analysis && tab === "insights" && !insights) queueMicrotask(() => void loadInsights());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, analysis]);

  async function runJdMatch() {
    if (jdText.trim().length < 80) return;
    setJdLoading(true);
    try {
      const res = await fetch("/api/jd-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: id, jdText }),
      });
      const data = await res.json();
      setJdResult(data);
    } finally { setJdLoading(false); }
  }

  if (loading) {
    return (
      <main className="grid min-h-[60vh] place-items-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-indigo-600" />
          <p className="mt-4 font-bold">Loading your report…</p>
        </div>
      </main>
    );
  }

  if (!analysis) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-xl font-extrabold">Report not found</p>
        <p className="mt-2 text-slate-500">It may have been deleted. Analyze a new resume to get started.</p>
        <Link href="/analyze" className="mt-6 inline-block rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white">Analyze Resume</Link>
      </main>
    );
  }

  const name = analysis.rawText ? candidateName(analysis.rawText) : null;
  const experienceMonths = analysis.rawText ? extractExperienceMonths(analysis.rawText) : analysis.experienceYears * 12;
  const experienceLabel = experienceMonths < 12 ? (experienceMonths ? experienceMonths + " months" : "Not quantified") : Math.floor(experienceMonths / 12) + " years" + (experienceMonths % 12 ? " " + experienceMonths % 12 + " months" : "");
  const evidence = relatedSkillEvidence(analysis.rawText || "", analysis.extractedSkills);
  const gaps = skillGapAnalysis(analysis.extractedSkills, matches.map(m => ({ job: m.job as any, missingSkills: m.missingSkills })), analysis.detectedRole, evidence);
  const projects = projectSuggestionsFor(analysis.targetRole || analysis.detectedRole);
  const assistantReport = { role: analysis.detectedRole, score: analysis.atsScore, skills: analysis.extractedSkills,
    experience: experienceLabel, projectCount: analysis.projects.length,
    jobs: matches.map(m => ({ title: m.job.title, company: m.job.company, score: m.matchScore })), gaps, suggestions: projects };
  const topMatch = matches[0];
  const rankReason = topMatch ? recommendationReason(topMatch.job, analysis.detectedRole) : "";
  const highestScore = matches.length ? Math.max(...matches.map(m => m.matchScore)) : 0;
  const avgMatch = matches.length ? Math.round(matches.reduce((a, m) => a + m.matchScore, 0) / matches.length) : 0;
  const strongCount = matches.filter(m => m.matchScore >= 70).length;

  const filtered = matches.filter(m => {
    if (filterCountry !== "All" && m.job.country !== filterCountry) return false;
    if (filterType !== "All" && m.job.type !== filterType) return false;
    if (filterWorkplace !== "All" && m.job.workplace !== filterWorkplace) return false;
    return true;
  });

  const countries = ["All", ...Array.from(new Set(matches.map(m => m.job.country)))];

  async function deleteAnalysis() {
    if (!confirm("Delete this analysis?")) return;
    await fetch(`/api/analyses/${id}`, { method: "DELETE" });
    router.push("/history");
  }

  async function downloadReport() {
    if (!analysis || downloading) return;
    setDownloading(true);
    try {
      const { downloadStyledReport } = await import("@/lib/report-pdf");
      downloadStyledReport({ name, role: analysis.detectedRole, experience: experienceLabel, education: analysis.education, projectCount: analysis.projects.length, score: analysis.atsScore, skills: analysis.extractedSkills, strong: strongCount, average: avgMatch, jobs: matches.map(m => ({ title: m.job.title, company: m.job.company, location: m.job.city + ", " + m.job.country, score: m.matchScore, relatedSkills: m.relatedSkills })), gaps, suggestions: projects, rankReason, highestScore });
    } catch { alert("PDF could not be generated. Please try again."); }
    finally { setDownloading(false); }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/analyze" className="flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-indigo-600"><ArrowLeft className="h-4 w-4" /> New analysis</Link>
        <div className="flex gap-2">
          <button onClick={downloadReport} disabled={downloading} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold hover:border-indigo-300"><Download className="h-4 w-4" /> {downloading ? "Generating PDF..." : "Download PDF"}</button>
          <button onClick={deleteAnalysis} className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Delete</button>
        </div>
      </div>

      {/* Header */}
      <div className="report-hero mt-6 rounded-[2rem] p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <span className="report-tag inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest"><Award className="h-3.5 w-3.5" /> Your Report</span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{name || "Resume Report"}</h1>
            <p className="mt-1 font-semibold text-indigo-700">{analysis.targetRole || analysis.detectedRole}</p>
            <p className="mt-2 text-slate-600">
              {experienceLabel} experience · {analysis.skillCount} skills detected · {analysis.projects.length} projects
              {analysis.targetCountry && <> · Target: {analysis.targetCity ? `${analysis.targetCity}, ` : ""}{analysis.targetCountry}</>}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.extractedSkills.slice(0, 12).map(s => (
                <span key={s} className="report-skill rounded-full px-3 py-1 text-xs font-bold">{s}</span>
              ))}
              {analysis.extractedSkills.length > 12 && <span className="report-skill rounded-full px-3 py-1 text-xs font-bold">+{analysis.extractedSkills.length - 12} more</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="rounded-3xl bg-white p-4 text-center text-slate-900 shadow-xl">
              {topMatch ? <MatchRing score={topMatch.matchScore} size={84} /> : <p className="text-2xl font-bold">—</p>}
              <p className="mt-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">Top job match</p>
              <p className="text-[10px] text-slate-500">Role-specific estimate</p>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="report-metric rounded-2xl px-4 py-2.5"><p className="text-2xl font-extrabold">{strongCount}</p><p className="text-xs text-slate-600">Strong matches (70%+)</p></div>
              <div className="report-metric rounded-2xl px-4 py-2.5"><p className="text-2xl font-extrabold">{matches.length}</p><p className="text-xs text-slate-600">Roles compared</p></div>
            </div>
          </div>
        </div>
      </div>

      <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <summary className="cursor-pointer font-bold text-indigo-700">How are these scores calculated?</summary>
        <p className="mt-2">The general resume quality estimate is {analysis.atsScore}/100. It reflects content signals such as skills, projects and education.</p>
        <p className="mt-2">Job matches compare your resume with each role’s listed requirements. The average across displayed roles is {avgMatch}%. Open a job’s details to see the skill comparison.</p>
      </details>
      {/* Summary cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Briefcase, label: "Experience", value: experienceLabel, sub: analysis.experienceYears >= 4 ? "Senior-ready" : analysis.experienceYears >= 2 ? "Mid-level ready" : "Entry / junior ready" },
          { icon: GraduationCap, label: "Education", value: analysis.education ? "Found" : "Not detected", sub: analysis.education || "Add education to boost ATS" },
          { icon: FolderGit2, label: "Projects", value: `${analysis.projects.length} found`, sub: analysis.projects.length >= 2 ? "Good portfolio signal" : "Add 2–3 projects to stand out" },
          { icon: Target, label: "Skills detected", value: String(analysis.skillCount), sub: "See the skill comparison in each role" },
        ].map(c => (
          <div key={c.label} className="report-stat rounded-3xl border border-slate-200 bg-white p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><c.icon className="h-5 w-5" /></span>
            <p className="mt-3 text-xs font-bold uppercase tracking-wide text-slate-400">{c.label}</p>
            <p className="mt-1 truncate font-extrabold text-slate-900">{c.value}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="report-section-tabs mt-8 flex flex-wrap items-center gap-2" aria-label="Report sections">
        {[
          { id: "jobs" as const, label: `Matched Jobs (${matches.length})`, icon: Briefcase },
          { id: "gaps" as const, label: "Skills to improve", icon: TrendingUp },
        ].map(t => (
          <button key={t.id} aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setMoreOpen(false); }} className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold ${tab === t.id ? "bg-indigo-600 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      <details open={moreOpen} onToggle={e => setMoreOpen(e.currentTarget.open)} className="mt-3 rounded-2xl border border-slate-200 bg-white p-3">
        <summary className="cursor-pointer text-sm font-bold text-indigo-700">More report tools {tab !== "jobs" && tab !== "gaps" ? `· ${tab}` : ""}</summary>
        <div className="mt-3 flex flex-wrap gap-2">
        {[
          { id: "projects" as const, label: "Projects to Add", icon: Lightbulb },
          { id: "insights" as const, label: "Salary + AI Tips", icon: IndianRupee },
          { id: "jd" as const, label: "JD Matcher", icon: FileCheck2 },
          { id: "chat" as const, label: "Chat assistant", icon: MessageCircle },
          { id: "reviews" as const, label: "Reviews", icon: Star },
        ].map(t => (
          <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold transition ${tab === t.id ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600 hover:text-slate-900"}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
        </div>
      </details>

      {tab === "chat" && <ReportChat report={assistantReport} />}
      {tab === "reviews" && <ReportReviews key={id} id={id} />}

      {tab === "jobs" && (
        <div className="mt-6">
          <h2 className="text-xl font-extrabold text-slate-900">Jobs compared with your resume</h2>
          <p className="mt-1 text-sm text-slate-600">Open “Show more details” on a job to see its description, required skills and your comparison.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <select value={filterCountry} onChange={e => setFilterCountry(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold outline-none">
              {countries.map(c => <option key={c} value={c}>{c === "All" ? "All countries" : c}</option>)}
            </select>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold outline-none">
              <option value="All">All types</option>
              {["Full-time", "Part-time", "Contract", "Internship", "Freelance"].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filterWorkplace} onChange={e => setFilterWorkplace(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold outline-none">
              <option value="All">Any workplace</option>
              {["Remote", "Hybrid", "On-site"].map(w => <option key={w} value={w}>{w}</option>)}
            </select>
            <span className="ml-auto text-sm text-slate-500">{filtered.length} of {matches.length} shown</span>
          </div>

          {topMatch && (
            <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
              <p className="flex items-center gap-2 text-sm font-extrabold text-indigo-900"><Target className="h-5 w-5" /> Top ranked role · {getMatchLabel(topMatch.matchScore).label}</p>
              <p className="mt-1 text-sm text-indigo-800">{topMatch.job.title} at {topMatch.job.company} · {topMatch.matchScore}% match. {topMatch.matchedSkills.length} listed skills detected.</p>
            </div>
          )}

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {filtered.slice(0, visibleJobs).map(m => (
              <JobCard key={m.id} job={m.job} matchScore={m.matchScore} matchedSkills={m.matchedSkills} missingSkills={m.missingSkills} relatedSkills={m.relatedSkills} breakdown={m.breakdown} />
            ))}
          </div>
          {filtered.length > visibleJobs && <button type="button" onClick={() => setVisibleJobs(n => n + 6)} className="mt-5 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-indigo-700">Show more jobs</button>}
          {filtered.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">No jobs match these filters. Try broadening.</p>}
        </div>
      )}

      {tab === "gaps" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><TrendingUp className="h-5 w-5 text-indigo-600" /> Missing skills — ranked by demand</h2>
            <p className="mt-1 text-sm text-slate-500">Based on relevant sample roles, prioritizing entry-level roles when available. High priority requires at least 3 roles requiring the skill. Small samples provide limited evidence.</p>
            <div className="mt-5 space-y-3">
              {gaps.map((g, i) => (
                <div key={g.skill} className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-900 text-sm font-extrabold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-slate-900">{g.skill} <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500">{g.category}</span></p>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${Math.min(100, g.demand * 18)}%` }} />
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${g.priority === "High" ? "bg-rose-100 text-rose-700" : g.priority === "Medium" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{g.priority}</span>
                    <p className="mt-1 text-[11px] text-slate-400">required in {g.requiredDemand} of {g.sampleSize} roles</p>
                  </div>
                </div>
              ))}
              {gaps.length === 0 && <p className="text-sm text-slate-500">No missing skills found in the available relevant sample roles.</p>}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-extrabold"><Route className="h-5 w-5 text-emerald-600" /> 4-week roadmap</h3>
              <ol className="mt-4 space-y-4">
                {[
                  { w: "Week 1", t: `Learn ${gaps[0]?.skill || "top gap"} fundamentals`, d: "Docs + 1 mini-project. Aim for 5 hrs/day." },
                  { w: "Week 2", t: `Build with ${gaps[1]?.skill || "second gap"}`, d: "Ship a small app and push to GitHub." },
                  { w: "Week 3", t: "Add a portfolio project", d: `Use: ${projects[0]?.title || "a real project"} — deploy it live.` },
                  { w: "Week 4", t: "Update resume & apply", d: "Add new skills + project, re-run analysis, apply to 5 strong matches." },
                ].map(s => (
                  <li key={s.w} className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700">{s.w.split(" ")[1]}</span>
                    <div><p className="text-sm font-extrabold">{s.t}</p><p className="text-xs text-slate-500">{s.d}</p></div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5">
              <p className="flex items-center gap-2 text-sm font-extrabold text-amber-800"><AlertTriangle className="h-4.5 w-4.5" /> Resume tips</p>
              <ul className="mt-2 space-y-1.5 text-sm text-amber-900">
                <li>• Add metrics: “reduced load time by 40%”</li>
                <li>• Mirror job keywords (ATS scans for them)</li>
                <li>• Keep to 1–2 pages, clear headings</li>
                <li>• Link GitHub / portfolio / LinkedIn</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === "projects" && (
        <div className="mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><Lightbulb className="h-5 w-5 text-amber-500" /> Projects to add for {analysis.detectedRole}</h2>
            <p className="mt-1 text-sm text-slate-500">Hiring managers love deployed projects. Pick one, build it, and add it to your resume with results.</p>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {projects.map(p => (
              <div key={p.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-lg transition">
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-700">{p.difficulty}</span>
                <h3 className="mt-3 font-extrabold text-slate-900">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.desc}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.skills.map(s => <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{s}</span>)}
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-600"><FolderGit2 className="h-4 w-4" /> Add to resume as: “{p.title} — {p.skills.slice(0, 2).join(", ")}”</p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-extrabold">Your current projects</h3>
            {analysis.projects.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {analysis.projects.map((p, i) => (
                  <li key={i} className="flex gap-2.5 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {p}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 flex items-center gap-2 text-sm text-amber-700"><AlertTriangle className="h-4 w-4" /> No projects detected — adding 2–3 projects can raise your ATS score by ~15 points.</p>
            )}
          </div>
        </div>
      )}

      {tab === "insights" && (
        <div className="mt-6 space-y-6">
          {insightsLoading && !insights ? (
            <div className="grid place-items-center rounded-3xl border border-slate-200 bg-white py-16"><Loader2 className="h-8 w-8 animate-spin text-indigo-600" /><p className="mt-3 text-sm font-semibold text-slate-500">Calculating salary & tips…</p></div>
          ) : insights ? (
            <>
              {/* Salary estimator */}
              <div className="rounded-[2rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-6 text-white sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-indigo-300"><IndianRupee className="h-4 w-4" /> Salary estimator</p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{insights.salary.currency} {insights.salary.low.toLocaleString()} – {insights.salary.high.toLocaleString()} <span className="text-base font-medium text-slate-300">/ year</span></h2>
                    <p className="mt-1 text-sm text-slate-300">{analysis.detectedRole} · {insights.salary.city}, {insights.salary.country} · {analysis.experienceYears} yrs exp</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={salaryCountry} onChange={e => { setSalaryCountry(e.target.value); loadInsights(e.target.value); }} className="rounded-full border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-bold text-white outline-none backdrop-blur">
                      {["United States", "India", "United Kingdom", "Germany", "Canada", "Australia", "United Arab Emirates", "Singapore", "Netherlands", "France", "Japan", "Brazil", "Remote"].map(c => <option key={c} value={c} className="text-slate-900">{c}</option>)}
                    </select>
                    {insightsLoading && <Loader2 className="h-5 w-5 animate-spin" />}
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur"><p className="text-xs text-slate-300">Conservative</p><p className="mt-1 text-xl font-extrabold">{insights.salary.currency} {insights.salary.low.toLocaleString()}</p></div>
                  <div className="rounded-2xl bg-white p-4 text-slate-900"><p className="text-xs text-slate-500">Market range</p><p className="mt-1 text-xl font-extrabold">{insights.salary.currency} {insights.salary.low.toLocaleString()} – {insights.salary.high.toLocaleString()}</p></div>
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur"><p className="text-xs text-slate-300">USD equivalent</p><p className="mt-1 text-xl font-extrabold">${insights.salary.usdLow.toLocaleString()} – ${insights.salary.usdHigh.toLocaleString()}</p></div>
                </div>
                <p className="mt-4 text-xs text-slate-400">Estimate based on role, experience, skill count & location. Add in-demand skills to increase your range.</p>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* ATS breakdown */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="flex items-center gap-2 font-extrabold"><BarChart3 className="h-5 w-5 text-indigo-600" /> Resume estimate breakdown</h3>
                  <div className="mt-5 space-y-4">
                    {insights.breakdown.map((b: any) => (
                      <div key={b.label}>
                        <div className="flex justify-between text-sm"><span className="font-bold">{b.label}</span><span className="font-extrabold text-slate-900">{b.score}<span className="text-slate-400">/{b.max}</span></span></div>
                        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${b.score / b.max >= 0.8 ? "bg-emerald-500" : b.score / b.max >= 0.5 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${(b.score / b.max) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{b.hint}</p>
                      </div>
                    ))}
                  </div>
                  {/* Category breakdown */}
                  <h4 className="mt-6 font-extrabold text-sm">Skill categories</h4>
                  <div className="mt-3 space-y-2.5">
                    {insights.categories.map((c: any) => (
                      <div key={c.category} className="flex items-center gap-3">
                        <span className="w-28 shrink-0 text-xs font-bold text-slate-600">{c.category}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${c.pct}%` }} /></div>
                        <span className="w-10 text-right text-xs font-extrabold">{c.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI suggestions */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="flex items-center gap-2 font-extrabold"><Lightbulb className="h-5 w-5 text-amber-500" /> AI resume suggestions</h3>
                  <div className="mt-4 space-y-3">
                    {insights.suggestions.map((s: any, i: number) => (
                      <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-extrabold text-slate-900">{s.title}</p>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${s.priority === "High" ? "bg-rose-100 text-rose-700" : s.priority === "Medium" ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-600"}`}>{s.priority}</span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                        <p className="mt-1.5 text-xs font-bold text-emerald-700">Impact: {s.impact}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cover letter */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-extrabold"><Mail className="h-5 w-5 text-indigo-600" /> Cover letter — ready to customize</h3>
                  <button onClick={() => { navigator.clipboard.writeText(insights.coverLetter); setCopiedCL(true); setTimeout(() => setCopiedCL(false), 2000); }} className="flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white">
                    {copiedCL ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />} {copiedCL ? "Copied!" : "Copy cover letter"}
                  </button>
                </div>
                <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-700">{insights.coverLetter}</pre>
                <p className="mt-3 text-xs text-slate-400">Replace [Your Name], email, phone & GitHub. Tailor the 2nd paragraph to the specific company.</p>
              </div>
            </>
          ) : null}
        </div>
      )}

      {tab === "jd" && (
        <div className="mt-6 space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><FileCheck2 className="h-5 w-5 text-emerald-600" /> Match against a specific job description</h2>
            <p className="mt-1 text-sm text-slate-500">Paste any JD from LinkedIn / Naukri / company site. We compare it with your resume skills instantly.</p>
            <textarea value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste job description here…" className="mt-4 h-56 w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100" />
            <button onClick={runJdMatch} disabled={jdLoading || jdText.trim().length < 80} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-extrabold text-white shadow-lg disabled:opacity-50">
              {jdLoading ? <><Loader2 className="h-5 w-5 animate-spin" /> Matching…</> : <><FileCheck2 className="h-5 w-5" /> Check Match</>}
            </button>
          </div>
          {jdResult && (
            <div className="animate-fade-up rounded-[2rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center gap-6">
                <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-slate-900">
                  <div className="text-center"><p className="text-3xl font-extrabold">{jdResult.score}%</p><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Match</p></div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-extrabold leading-snug">{jdResult.verdict}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Matched ({jdResult.matched.length})</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">{jdResult.matched.map((s: string) => <span key={s} className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-slate-800">{s}</span>)}</div>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-300"><XCircle className="h-4 w-4" /> Missing ({jdResult.missing.length})</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">{jdResult.missing.map((s: string) => <span key={s} className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-slate-800">{s}</span>)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Skills detail */}
      <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-extrabold"><Target className="h-5 w-5 text-indigo-600" /> Skills detected in your resume ({analysis.extractedSkills.length})</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {analysis.extractedSkills.map(s => (
            <span key={s} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{s} <span className="font-medium text-indigo-400">· {SKILL_TO_CATEGORY[s] || "General"}</span></span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {analysis.targetCountry || "Any country"}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {analysis.targetType || "Any type"}</span>
          <span className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {analysis.targetWorkplace || "Any workplace"}</span>
        </div>
      </div>
    </main>
  );
}
