"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, FileText, Loader2, Sparkles, UploadCloud, Wand2 } from "lucide-react";
import { COUNTRIES, CITIES_BY_COUNTRY, JOB_TYPES, WORKPLACES } from "@/lib/matching";
import { SAMPLE_RESUME } from "@/lib/skills";

export default function AnalyzePage() {
  return <Suspense fallback={<main className="p-10">Loading…</main>}><AnalyzeInner /></Suspense>;
}

function AnalyzeInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState(() => search.get("sample") === "1" ? SAMPLE_RESUME : "");
  const [paste, setPaste] = useState(() => search.get("sample") === "1");
  const [role, setRole] = useState("");
  const [country, setCountry] = useState("All");
  const [city, setCity] = useState("All");
  const [type, setType] = useState("All");
  const [workplace, setWorkplace] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [step]);

  function selectFile(f?: File) {
    if (!f) return;
    if (!/\.(pdf|docx|txt|md)$/i.test(f.name)) { setError("Choose a PDF, DOCX or TXT file."); return; }
    setFile(f); setText(""); setPaste(false); setError("");
  }
  function next() {
    if (step === 0 && !file && text.trim().length < 50) {
      setError("Upload a resume or paste at least a few lines to continue."); return;
    }
    setError(""); setStep(s => Math.min(2, s + 1));
  }
  function back() { setError(""); setStep(s => Math.max(0, s - 1)); }
  async function analyze() {
    setError(""); setLoading(true);
    try {
      let res: Response;
      const preferences = { targetRole: role, targetCountry: country, targetCity: city, targetType: type, targetWorkplace: workplace };
      if (file && /\.pdf$/i.test(file.name)) {
        let extracted: string;
        try {
          const { readPdfText } = await import("@/lib/read-pdf-text");
          extracted = await readPdfText(file);
        } catch {
          throw Error("Could not read this PDF. Try a text-based PDF or paste your resume text instead.");
        }
        if (extracted.length < 50) throw Error("This PDF has little readable text. For scanned PDFs, paste the resume text instead.");
        res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: extracted, fileName: file.name, ...preferences }) });
      } else if (file) {
        const form = new FormData(); form.append("file", file);
        Object.entries(preferences).forEach(([key, value]) => form.append(key, value));
        res = await fetch("/api/analyze", { method: "POST", body: form });
      } else {
        res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, ...preferences }) });
      }
      const responseText = await res.text();
      let data;
      try { data = JSON.parse(responseText); } catch { throw Error("The server could not complete the analysis. Please try again."); }
      if (!res.ok) throw Error(data.error || "Analysis failed.");
      router.push(`/results/${data.analysis.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setLoading(false); }
  }
  const cities = country === "All" ? [] : (CITIES_BY_COUNTRY[country] || []);
  const display = (v: string, fallback: string) => v === "All" ? fallback : v;
  return (
    <main className="flow-shell mx-auto px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm font-bold text-slate-600 hover:text-indigo-700">← Home</Link>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Analyze your resume</h1>
      <p className="mt-2 text-slate-600">Three short steps to compare your resume with relevant opportunities.</p>
      <ol className="flow-steps mt-6 grid grid-cols-3" aria-label="Analysis steps">
        {["Resume", "Preferences", "Review"].map((label, i) => (
          <li key={label} aria-current={step === i ? "step" : undefined} className={`rounded-xl border px-3 py-3 text-sm font-bold ${step === i ? "border-indigo-300 bg-indigo-50 text-indigo-800" : i < step ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-500"}`}>
            <span className="step-number" aria-hidden="true">{i + 1}</span><span>{label}</span>
          </li>
        ))}
      </ol>
      <section className="flow-panel mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
        <h2 ref={heading} tabIndex={-1} className="text-xl font-extrabold text-slate-900 outline-none">{["Add your resume", "Choose your preferences", "Review and analyze"][step]}</h2>
        {step === 0 && <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-600">Upload a PDF, DOCX or text file. You can also paste your resume below.</p>
          <div onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); selectFile(e.dataTransfer.files[0]); }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center ${dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-slate-50"}`}>
            <UploadCloud className="mx-auto h-8 w-8 text-indigo-600" />
            <p className="mt-2 break-words font-bold">{file ? file.name : "Drop your resume here"}</p>
            <input ref={fileInput} type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" tabIndex={-1} onChange={e => selectFile(e.target.files?.[0])} />
            <button type="button" onClick={() => fileInput.current?.click()} className="mt-3 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">{file ? "Change file" : "Choose a file"}</button>
          </div>
          <button type="button" aria-expanded={paste} onClick={() => setPaste(!paste)} className="flex items-center gap-2 text-sm font-bold text-indigo-700"><FileText className="h-4 w-4" /> {paste ? "Hide text entry" : "Paste resume text instead"}</button>
          {paste && <label className="block text-sm font-bold">Resume text
            <textarea value={text} onChange={e => { setText(e.target.value); setFile(null); }} placeholder="Add your skills, experience, education and projects" className="mt-2 min-h-44 w-full rounded-xl border border-slate-300 p-3 font-normal" />
          </label>}
          <button type="button" onClick={() => { setFile(null); setText(SAMPLE_RESUME); setPaste(true); setError(""); }} className="flex items-center gap-2 text-sm font-bold text-slate-600"><Wand2 className="h-4 w-4" /> Try a sample resume</button>
        </div>}
        {step === 1 && <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-600">All preferences are optional. Choose only what matters to you.</p>
          <label className="block text-sm font-bold">Desired role or field
            <input value={role} onChange={e => setRole(e.target.value)} maxLength={80} placeholder="e.g. Data Analyst" className="mt-2 w-full rounded-xl border border-slate-300 p-3 font-normal" />
            <span className="mt-1 block text-xs font-normal text-slate-500">Leave blank to use the role detected from your resume.</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">Country
              <select value={country} onChange={e => { setCountry(e.target.value); setCity("All"); }} className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 font-normal">
                <option value="All">All countries</option>{COUNTRIES.filter(c => c !== "Remote").map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">City
              <input value={city === "All" ? "" : city} onChange={e => setCity(e.target.value || "All")} list="city-options" placeholder="Any city" className="mt-2 w-full rounded-xl border border-slate-300 p-3 font-normal" />
              <datalist id="city-options">{cities.filter(c => c !== "All").map(c => <option key={c} value={c} />)}</datalist>
            </label>
          </div>
          <label className="block text-sm font-bold">Opportunity type
            <select value={type} onChange={e => setType(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 font-normal">
              <option value="All">Any type</option>{JOB_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold">Workplace
            <select value={workplace} onChange={e => setWorkplace(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 font-normal">
              <option value="All">Anywhere</option>{WORKPLACES.map(w => <option key={w}>{w}</option>)}
            </select>
          </label>
        </div>}
        {step === 2 && <div className="mt-4">
          <p className="text-sm text-slate-600">Check your choices before starting. You can go back to edit them.</p>
          <dl className="mt-4 divide-y divide-slate-200 rounded-2xl bg-slate-50 px-4">
            {[["Resume", file?.name || "Pasted resume text"], ["Desired role", role || "Detect from resume"], ["Location", [display(city, ""), display(country, "All countries")].filter(Boolean).join(", ")], ["Opportunity", display(type, "Any type")], ["Workplace", display(workplace, "Anywhere")]].map(([k,v]) =>
              <div key={k} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><dt className="text-slate-600">{k}</dt><dd className="break-words font-bold text-slate-900">{v}</dd></div>)}
          </dl>
        </div>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
          {step > 0 ? <button type="button" onClick={back} disabled={loading} className="flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold"><ArrowLeft className="h-4 w-4" /> Back</button> : <span />}
          {step < 2 ? <button type="button" onClick={next} className="flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">Continue <ArrowRight className="h-4 w-4" /></button> :
            <button type="button" onClick={analyze} disabled={loading} className="flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {loading ? "Analyzing…" : "Analyze and find matches"}</button>}
        </div>
      </section>
      {step === 0 && <p className="mt-4 text-sm text-slate-600">Need a resume first? <Link href="/resume-builder" className="font-bold text-indigo-700 underline">Open resume builder</Link></p>}
    </main>
  );
}
