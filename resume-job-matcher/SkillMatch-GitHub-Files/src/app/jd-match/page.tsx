"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FileCheck2, FileSearch, Loader2, Sparkles, CheckCircle2, XCircle, AlertCircle, ArrowRight, Copy, Check } from "lucide-react";
import { SAMPLE_RESUME, extractSkills } from "@/lib/skills";

const SAMPLE_JD = `Senior Frontend Developer — NovaPay (San Francisco, Hybrid)

We are looking for a Senior Frontend Developer to build fintech experiences for millions of users.

Responsibilities:
- Build React + TypeScript applications with Next.js
- Own features end-to-end with design and product
- Mentor junior engineers and lead frontend architecture
- Optimize performance and accessibility

Required:
- 4+ years React, TypeScript, JavaScript
- Experience with Tailwind CSS, REST API, GraphQL
- Strong understanding of responsive design and UI/UX
- Experience with Jest, CI/CD, Git

Nice to have:
- Framer Motion, Three.js, AWS, Figma
- Experience with WebSockets and real-time features

Benefits: Competitive salary, remote flexibility, learning budget.`;

export default function JdMatchPage() {
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/analyses").then(r => r.json()).then(d => setHistory(d.analyses || [])).catch(() => {});
  }, []);

  function loadSamples() {
    setResumeText(SAMPLE_RESUME);
    setJdText(SAMPLE_JD);
  }

  async function match() {
    setError("");
    if (resumeText.trim().length < 50) { setError("Paste your resume text first (or load sample)."); return; }
    if (jdText.trim().length < 80) { setError("Paste a full job description (at least a few lines)."); return; }
    setLoading(true);
    try {
      const skills = extractSkills(resumeText);
      const res = await fetch("/api/jd-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeSkills: skills, jdText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Match failed");
      setResult(data);
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
    } finally { setLoading(false); }
  }

  function copyVerdict() {
    if (!result) return;
    navigator.clipboard.writeText(`JD Match: ${result.score}% — ${result.verdict}\nMatched: ${result.matched.join(", ")}\nMissing: ${result.missing.join(", ")}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">Job Description Matcher</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Paste a JD. Get your match %.</h1>
        <p className="mt-3 text-slate-600">Found a job you love? Paste the job description and your resume — we&apos;ll tell you exactly how well you match, what&apos;s missing, and what to add before applying.</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={loadSamples} className="flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-600">
          <Sparkles className="h-4 w-4" /> Load sample resume + JD
        </button>
        {history.length > 0 && (
          <Link href="/analyze" className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold hover:border-indigo-300">
            <FileSearch className="h-4 w-4" /> Use my last analysis ({history.length} saved)
          </Link>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="flex items-center gap-2 text-sm font-extrabold"><FileSearch className="h-4 w-4 text-indigo-600" /> Your resume text</label>
          <textarea value={resumeText} onChange={e => setResumeText(e.target.value)} placeholder="Paste resume here…" className="mt-3 h-72 w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100" />
          <p className="mt-2 text-xs text-slate-400">{resumeText.length} chars · {extractSkills(resumeText).length} skills detected</p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="flex items-center gap-2 text-sm font-extrabold"><FileCheck2 className="h-4 w-4 text-emerald-600" /> Job description</label>
          <textarea value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste job description here — title, responsibilities, required skills…" className="mt-3 h-72 w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100" />
          <p className="mt-2 text-xs text-slate-400">{jdText.length} chars</p>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      <button onClick={match} disabled={loading} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-4 text-base font-extrabold text-white shadow-xl shadow-indigo-600/25 hover:opacity-95 disabled:opacity-60">
        {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> Matching…</> : <><FileCheck2 className="h-5 w-5" /> Check My Match</>}
      </button>

      {result && (
        <div className="mt-8 animate-fade-up">
          <div className="rounded-[2rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center gap-6">
              <div className="relative grid h-28 w-28 place-items-center rounded-full bg-white text-slate-900 shadow-2xl">
                <svg width="112" height="112" className="-rotate-90 absolute">
                  <circle cx="56" cy="56" r="48" fill="none" stroke="#E2E8F0" strokeWidth="8" />
                  <circle cx="56" cy="56" r="48" fill="none" stroke={result.score >= 70 ? "#10B981" : result.score >= 45 ? "#F59E0B" : "#F43F5E"} strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 48} strokeDashoffset={2 * Math.PI * 48 - (result.score / 100) * 2 * Math.PI * 48} />
                </svg>
                <span className="text-3xl font-extrabold">{result.score}%</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Your JD match</p>
                <p className="mt-1 text-xl font-extrabold leading-snug sm:text-2xl">{result.verdict}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-white/10 px-3 py-1.5 font-bold">{result.matched.length} matched</span>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 font-bold">{result.missing.length} missing</span>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 font-bold">{result.jdSkills.length} skills in JD</span>
                </div>
              </div>
              <button onClick={copyVerdict} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-slate-900">
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />} {copied ? "Copied!" : "Copy result"}
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="flex items-center gap-2 font-extrabold text-emerald-800"><CheckCircle2 className="h-5 w-5" /> You have ({result.matched.length})</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.matched.map((s: string) => <span key={s} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-sm">{s}</span>)}
                {result.matched.length === 0 && <p className="text-sm text-emerald-700">No overlap found — check skill names.</p>}
              </div>
            </div>
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5">
              <p className="flex items-center gap-2 font-extrabold text-rose-800"><XCircle className="h-5 w-5" /> Missing ({result.missing.length})</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.missing.map((s: string) => <span key={s} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-rose-700 shadow-sm">{s}</span>)}
                {result.missing.length === 0 && <p className="text-sm text-rose-700">Nothing missing — perfect match!</p>}
              </div>
              {result.missing.length > 0 && <p className="mt-3 text-xs leading-relaxed text-rose-700">Learn these in order. Add them to your resume only if you can back them up with projects.</p>}
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="flex items-center gap-2 font-extrabold text-slate-800"><Sparkles className="h-5 w-5 text-indigo-600" /> Your extras ({result.extra.length})</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.extra.slice(0, 12).map((s: string) => <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{s}</span>)}
              </div>
              <p className="mt-3 text-xs text-slate-500">These are your strengths — highlight them in your cover letter.</p>
            </div>
          </div>

          <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6">
            <p className="font-extrabold">What to do next</p>
            <ol className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
              <li className="rounded-xl bg-slate-50 p-3"><strong className="text-slate-900">1.</strong> Learn top missing skill with a mini-project</li>
              <li className="rounded-xl bg-slate-50 p-3"><strong className="text-slate-900">2.</strong> Mirror JD keywords in your resume</li>
              <li className="rounded-xl bg-slate-50 p-3"><strong className="text-slate-900">3.</strong> Apply + tailor cover letter to this JD</li>
            </ol>
            <Link href="/analyze" className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">Get full report <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      )}
    </main>
  );
}
