"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import GuideChat from "@/components/GuideChat";
import { skillGapAnalysis, type JobLike } from "@/lib/matching";
import { relatedSkillEvidence } from "@/lib/skill-evidence";
import { extractExperienceMonths } from "@/lib/resume-extraction";
import { projectSuggestionsFor } from "@/lib/skills";
import type { AssistantReport } from "@/lib/report-assistant";

type ReportResponse = {
  analysis: { detectedRole: string; atsScore: number; extractedSkills: string[]; rawText: string; projects: string[]; experienceYears: number; targetRole?: string };
  matches: { job: JobLike; matchScore: number; missingSkills: string[] }[];
};

export default function ChatLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<AssistantReport | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [retry, setRetry] = useState(0);
  const launch = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = pathname?.match(/^\/results\/([0-9a-f-]+)\/?$/i)?.[1];

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    if (!id) {
      let active = true;
      queueMicrotask(() => { if (active) { setReport(null); setStatus("idle"); } });
      return () => { active = false; };
    }
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) { setReport(null); setStatus("loading"); } });
    fetch(`/api/analyses/${id}`, { signal: controller.signal }).then(r => {
      if (!r.ok) throw Error();
      return r.json() as Promise<ReportResponse>;
    }).then(({ analysis: a, matches }) => {
      const skills = a.extractedSkills || [];
      const evidence = relatedSkillEvidence(a.rawText || "", skills);
      const months = a.rawText ? extractExperienceMonths(a.rawText) : a.experienceYears * 12;
      if (controller.signal.aborted) return;
      setReport({
        role: a.targetRole || a.detectedRole, score: a.atsScore, skills,
        experience: months ? `${months} months` : "not quantified", projectCount: a.projects.length,
        jobs: matches.map(m => ({ title: m.job.title, company: m.job.company, score: m.matchScore })),
        gaps: skillGapAnalysis(skills, matches, a.detectedRole, evidence),
        suggestions: projectSuggestionsFor(a.targetRole || a.detectedRole),
      });
      setStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [id, open, retry]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(false); launch.current?.focus(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() { setOpen(false); launch.current?.focus(); }
  return <aside className="chat-launcher fixed z-[60] flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
    {open && <div ref={panel} tabIndex={-1} id="floating-chat" role="region" aria-label="SkillMatch guide" className="chat-panel w-[min(410px,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div><h2 className="text-lg font-extrabold text-slate-900">SkillMatch guide</h2><p className="text-xs text-slate-500">Step-by-step help</p></div>
        <button type="button" onClick={close} aria-label="Close chat" className="rounded-full p-2 text-slate-600 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </div>
      {id && status === "loading" && <p role="status" className="p-3 text-sm">Loading your report…</p>}
      {id && status === "error" && <p role="status" className="p-3 text-sm">Could not load your report. <button type="button" onClick={() => setRetry(n => n+1)} className="font-bold text-indigo-700 underline">Try again</button></p>}
      {(!id || status === "ready" && report) && <GuideChat key={id || pathname} report={id ? report : null} page={pathname || "/"} />}
    </div>}
    <button ref={launch} type="button" aria-expanded={open} aria-controls="floating-chat" onClick={() => open ? close() : setOpen(true)} className="flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 font-bold text-white shadow-xl hover:bg-indigo-700">
      {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />} {open ? "Close guide" : "Need help?"}
    </button>
  </aside>;
}
