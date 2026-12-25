"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { History, Loader2, Trash2, FileSearch, ArrowRight, MapPin, Clock } from "lucide-react";

type Analysis = {
  id: string;
  detectedRole: string;
  extractedSkills: string[];
  experienceYears: number;
  atsScore: number;
  skillCount: number;
  targetCountry: string | null;
  targetCity: string | null;
  targetType: string | null;
  targetWorkplace: string | null;
  createdAt: string;
  fileName: string | null;
};

export default function HistoryPage() {
  const [items, setItems] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/analyses");
    const data = await res.json();
    setItems(data.analyses || []);
    setLoading(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analyses", { signal: controller.signal }).then(r => r.json()).then(data => {
      setItems(data.analyses || []); setLoading(false);
    }).catch(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function remove(id: string) {
    if (!confirm("Delete this analysis?")) return;
    await fetch(`/api/analyses/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">History</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Past analyses</h1>
          <p className="mt-2 text-slate-600">Revisit reports, compare scores, and track your progress.</p>
        </div>
        <Link href="/analyze" className="flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-600">
          <FileSearch className="h-4 w-4" /> New analysis
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 grid place-items-center rounded-3xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <History className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-extrabold">No analyses yet</p>
          <p className="mt-1 text-sm text-slate-500">Your reports will appear here after you analyze a resume.</p>
          <Link href="/analyze" className="mt-5 inline-block rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white">Analyze my resume</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map(a => (
            <div key={a.id} className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-lg transition">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-slate-900">{a.detectedRole}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{new Date(a.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · {a.fileName || "Pasted text"}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${a.atsScore >= 70 ? "bg-emerald-100 text-emerald-700" : a.atsScore >= 50 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"}`}>ATS {a.atsScore}</span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{a.experienceYears} yrs · {a.skillCount} skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {a.extractedSkills.slice(0, 5).map(s => <span key={s} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{s}</span>)}
                {a.extractedSkills.length > 5 && <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">+{a.extractedSkills.length - 5}</span>}
              </div>
              {(a.targetCountry || a.targetType || a.targetWorkplace) && (
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                  {a.targetCountry && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {a.targetCity ? `${a.targetCity}, ` : ""}{a.targetCountry}</span>}
                  {a.targetType && <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {a.targetType}</span>}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link href={`/results/${a.id}`} className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-600 hover:underline">View report <ArrowRight className="h-4 w-4" /></Link>
                <button onClick={() => remove(a.id)} className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
