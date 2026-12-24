"use client";
import { useEffect, useRef, useState } from "react";
import { readWorkspace, saveVersion } from "@/lib/career-workspace";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Download, Upload, FileText, Save, Printer, Sparkles, FileSearch } from "lucide-react";
import { emptyDraft, emptyEducation, emptyProject, emptyExperience, emptyCertificate, draftFromText, draftToText, readDraft, mergeDraft, type ResumeDraft } from "@/lib/resume-builder";
import { resumeLayout, resumeContact, needsPrintFonts } from "@/lib/resume-layout";

const KEY = "skillmatch-resume-draft-v1";
type Field = [string, string, boolean?];
const inputClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const actionClass = "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-indigo-400 disabled:opacity-50";
const primaryClass = "inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50";
function FieldInput({ label, value, change, multiline=false, placeholder="" }: { label: string; value: string; change: (s: string) => void; multiline?: boolean; placeholder?: string }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}
    {multiline ? <textarea value={value} onChange={e => change(e.target.value)} placeholder={placeholder} rows={3} className={inputClass} /> :
      <input value={value} onChange={e => change(e.target.value)} placeholder={placeholder} className={inputClass} />}
  </label>;
}
function Entries<T extends {id: string}>({ title, rows, fields, add, update, remove, extra }: {
  title: string; rows: T[]; fields: Field[]; add: () => void; update: (id: string, key: string, value: string) => void;
  remove: (id: string) => void; extra?: (row: T) => React.ReactNode;
}) {
  return <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-extrabold">{title}</h2>
      <button type="button" onClick={add} className={actionClass}><Plus className="h-4 w-4" /> Add</button>
    </div>
    {rows.map((row, i) => <div key={row.id} className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{title} {i+1}</span>
        <button type="button" aria-label={"Remove " + title + " " + (i+1)} onClick={() => remove(row.id)} className="rounded-lg p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button></div>
      {fields.map(([key,label,multi]) => <FieldInput key={key} label={label} value={String((row as Record<string, unknown>)[key] || "")} change={v => update(row.id,key,v)} multiline={multi} />)}
      {extra?.(row)}
    </div>)}
  </section>;
}
function Preview({ draft }: { draft: ResumeDraft }) {
  return <article className="resume-print bg-white text-slate-900">
    <header className="border-b border-slate-300 pb-4">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{draft.name || "Your name"}</h1>
      {draft.headline && <p className="mt-1 text-base text-slate-700">{draft.headline}</p>}
      {resumeContact(draft) && <p className="mt-2 break-words text-xs text-slate-600">{resumeContact(draft)}</p>}
    </header>
    {resumeLayout(draft).map(section => <section key={section.heading} className="mt-4">
      <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-indigo-800">{section.heading}</h2>
      {section.blocks.map((b,i) => <div key={i} className="resume-block mb-3">
        {b.title && <p className="text-sm font-bold">{b.title}</p>}
        {b.subtitle && <p className="text-xs text-slate-600">{b.subtitle}</p>}
        {b.body && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{b.body}</p>}
        {b.link && <p className="break-words text-xs text-indigo-700">{b.link}</p>}
      </div>)}
    </section>)}
    {!resumeLayout(draft).length && <p className="mt-5 text-sm text-slate-400">Your sections will appear here as you type.</p>}
  </article>;
}

export default function ResumeBuilder() {
  const router = useRouter();
  const [draft,setDraft] = useState<ResumeDraft>(emptyDraft);
  const [message,setMessage] = useState("");
  const [pending,setPending] = useState<ResumeDraft | null>(null);
  const [busy,setBusy] = useState(false);
  const [savedAvailable,setSavedAvailable] = useState(false);
  const [versionName,setVersionName] = useState("");
  const resumeFile = useRef<HTMLInputElement>(null), certFile = useRef<HTMLInputElement>(null), jsonFile = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
    if (!active) return;
    try {
      setSavedAvailable(!!localStorage.getItem(KEY));
      const id = new URLSearchParams(window.location.search).get("version");
      if (id) {
        const version = readWorkspace().versions.find(v => v.id === id);
        const restored = version && readDraft(version.draft);
        if (restored) { setDraft(restored); setVersionName(version!.name); setMessage("Version opened. Save a new snapshot after editing."); }
        else setMessage("This version was not found in this browser.");
      }
    } catch {}
    });
    return () => { active = false; };
  }, []);
  function set<K extends keyof ResumeDraft>(key: K, value: ResumeDraft[K]) { setDraft(d => ({ ...d, [key]: value })); }
  function update(key: "education"|"projects"|"experience"|"certificates", id: string, field: string, value: string | boolean) {
    setDraft(d => ({ ...d, [key]: d[key].map(row => row.id === id ? { ...row, [field]: value } : row) }));
  }
  function remove(key: "education"|"projects"|"experience"|"certificates", id: string) {
    setDraft(d => ({ ...d, [key]: d[key].filter(row => row.id !== id) }));
  }
  async function importFile(file: File | undefined, certificate=false) {
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      if (file.size > 5*1024*1024) throw Error("Please use a file under 5 MB.");
      if (certificate) {
        const title = file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ");
        setDraft(d => ({ ...d, certificates: [...d.certificates,{ ...emptyCertificate(),title }] }));
        setMessage("Certificate entry added from the filename. Enter the issuer and date. The file itself is not included in the PDF.");
        return;
      }
      const form = new FormData(); form.append("file",file);
      const r = await fetch("/api/resume-import",{ method:"POST",body:form });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || "Import failed.");
      setPending(draftFromText(data.text)); setMessage("Review the imported fields before merging or replacing your draft.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Import failed."); }
    finally { setBusy(false); }
  }
  async function importJson(file?: File) {
    if (!file) return;
    try {
      const value = readDraft(JSON.parse(await file.text()));
      if (!value) throw Error();
      setPending(value); setMessage("Choose whether to merge or replace your current draft.");
    } catch { setMessage("This is not a valid SkillMatch draft file."); }
  }
  function saveLocal() {
    try { localStorage.setItem(KEY,JSON.stringify(draft)); setSavedAvailable(true); setMessage("Draft saved in this browser on this device."); }
    catch { setMessage("Could not save in this browser. Use Download editable draft instead."); }
  }
  function loadLocal() {
    try {
      const value = readDraft(JSON.parse(localStorage.getItem(KEY) || "null"));
      if (!value) throw Error();
      setPending(value); setMessage("Saved draft is ready to merge or replace.");
    } catch { setMessage("No saved draft could be loaded."); }
  }
  function downloadDraft() {
    const u = URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:"application/json"}));
    const a = document.createElement("a"); a.href=u; a.download="skillmatch-editable-draft.json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u),30000);
  }
  function suggestSummary() {
    const education = draft.education.find(e => e.course || e.school);
    const parts = [draft.headline ? draft.headline + "." : "", draft.skills ? "Skills include " + draft.skills.replace(/[.\s]+$/,"") + "." : "",
      education ? "Education: " + [education.course,education.school].filter(Boolean).join(" at ") + "." : ""].filter(Boolean);
    if (!parts.length) { setMessage("Add a role, skills or education first."); return; }
    set("summary",parts.join(" ")); setMessage("Summary suggested from your entries. Edit it as needed.");
  }
  async function analyze() {
    const text = draftToText(draft);
    if (text.length < 50) { setMessage("Add your name and more details before analyzing."); return; }
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/analyze",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text})});
      const data = await r.json(); if (!r.ok) throw Error(data.error || "Analysis failed.");
      router.push("/results/" + data.analysis.id);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Analysis failed."); }
    finally { setBusy(false); }
  }
  async function pdf() {
    if (!draft.name.trim()) { setMessage("Add your name before downloading."); return; }
    setBusy(true); setMessage("");
    try { const { downloadResume } = await import("@/lib/resume-export"); await downloadResume(draft); }
    catch (e) { setMessage(e instanceof Error ? e.message : "PDF could not be generated. Try Print / Save PDF."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div className="builder-ui">
      <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">Resume tools</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Resume Builder</h1>
      <p className="mt-2 max-w-3xl text-slate-600">Build a fresher-friendly resume, edit an existing draft, and download a clean PDF. Only include details you want to share.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <input ref={resumeFile} type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={e => { void importFile(e.target.files?.[0]); e.target.value=""; }} />
        <input ref={certFile} type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={e => { void importFile(e.target.files?.[0],true); e.target.value=""; }} />
        <input ref={jsonFile} type="file" accept=".json,application/json" hidden onChange={e => { void importJson(e.target.files?.[0]); e.target.value=""; }} />
        <button disabled={busy} onClick={() => resumeFile.current?.click()} className={actionClass}><Upload className="h-4 w-4" /> Import resume</button>
        <button onClick={() => jsonFile.current?.click()} className={actionClass}>Import editable draft</button>
        <button onClick={saveLocal} className={actionClass}><Save className="h-4 w-4" /> Save on this device</button>
        {savedAvailable && <button onClick={loadLocal} className={actionClass}>Load saved draft</button>}
        <button onClick={downloadDraft} className={actionClass}>Download editable draft</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <input aria-label="Resume version name" value={versionName} onChange={e => setVersionName(e.target.value)} placeholder="Version name, e.g. Finance internship" className="rounded-xl border border-slate-300 px-3 py-2 text-sm"/>
        <button className={actionClass} disabled={!draft.name.trim()} onClick={() => { saveVersion(versionName,draft); setMessage("Named resume version saved in this browser."); }}>Save as version</button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Resume imports send the selected file to this app for text extraction. Certificate entries use the filename only. Device saves stay in this browser.</p>
      {message && <p role="status" className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}
      {pending && <div className="mt-3 rounded-2xl border border-indigo-200 bg-white p-4">
        <p className="font-bold">Imported draft ready</p><p className="mt-1 text-sm text-slate-600">Check all fields after import. Merge keeps existing personal fields and adds imported sections.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={primaryClass} onClick={() => { setDraft(d => mergeDraft(d,pending)); setPending(null); setMessage("Imported details merged. Review for duplicates."); }}>Merge</button>
          <button className={actionClass} onClick={() => { setDraft(pending); setPending(null); setMessage("Draft replaced with imported details."); }}>Replace draft</button>
          <button className={actionClass} onClick={() => setPending(null)}>Cancel</button>
        </div>
      </div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)]">
        <div className="space-y-4">
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-extrabold">Personal details</h2>
            <FieldInput label="Full name" value={draft.name} change={v => set("name",v)} placeholder="Your name" />
            <FieldInput label="Desired role or headline" value={draft.headline} change={v => set("headline",v)} placeholder="e.g. Commerce graduate" />
            <FieldInput label="Email (optional)" value={draft.email} change={v => set("email",v)} />
            <FieldInput label="Phone (optional)" value={draft.phone} change={v => set("phone",v)} />
            <FieldInput label="City / location (optional)" value={draft.location} change={v => set("location",v)} />
            <FieldInput label="Portfolio or profile links (optional)" value={draft.links} change={v => set("links",v)} />
          </section>
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-extrabold">Summary and skills</h2>
            <FieldInput label="Summary (optional)" value={draft.summary} change={v => set("summary",v)} multiline />
            <button type="button" onClick={suggestSummary} className={actionClass}><Sparkles className="h-4 w-4" /> Suggest from my details</button>
            <FieldInput label="Skills, separated by commas" value={draft.skills} change={v => set("skills",v)} multiline />
          </section>
          <Entries title="Education" rows={draft.education} fields={[["school","School / college"],["course","Degree / course (optional)"],["period","Years (optional)"]]}
            add={() => set("education",[...draft.education,emptyEducation()])} update={(id,k,v) => update("education",id,k,v)} remove={id => remove("education",id)}
            extra={row => <><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={row.showGrade} onChange={e => update("education",row.id,"showGrade",e.target.checked)} /> Show marks, CGPA or grade</label>
              {row.showGrade && <FieldInput label="Marks / grade (optional)" value={row.grade} change={v => update("education",row.id,"grade",v)} />}</>} />
          <Entries title="Projects" rows={draft.projects} fields={[["title","Project name"],["details","What you did",true],["link","Project link (optional)"]]}
            add={() => set("projects",[...draft.projects,emptyProject()])} update={(id,k,v) => update("projects",id,k,v)} remove={id => remove("projects",id)} />
          <Entries title="Experience" rows={draft.experience} fields={[["role","Role"],["organization","Organization"],["period","Dates"],["details","What you did",true]]}
            add={() => set("experience",[...draft.experience,emptyExperience()])} update={(id,k,v) => update("experience",id,k,v)} remove={id => remove("experience",id)} />
          <Entries title="Certifications" rows={draft.certificates} fields={[["title","Certificate name"],["issuer","Issuer"],["date","Date"],["reference","Credential link (optional)"]]}
            add={() => set("certificates",[...draft.certificates,emptyCertificate()])} update={(id,k,v) => update("certificates",id,k,v)} remove={id => remove("certificates",id)} />
          <button disabled={busy} onClick={() => certFile.current?.click()} className={actionClass}><FileText className="h-4 w-4" /> Add certificate from file</button>
        </div>
        <aside className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">Live preview</h2>
              <button disabled={busy || !draft.name.trim()} onClick={() => void pdf()} className={primaryClass}><Download className="h-4 w-4" /> Download PDF</button>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><Preview draft={draft} /></div>
            {needsPrintFonts(draft) && <p className="mt-2 text-sm text-amber-800">Use Print / Save PDF for characters outside the included font.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button disabled={!draft.name.trim()} onClick={() => window.print()} className={actionClass}><Printer className="h-4 w-4" /> Print / Save PDF</button>
              <button disabled={busy} onClick={() => void analyze()} className={actionClass}><FileSearch className="h-4 w-4" /> Analyze this resume</button>
            </div>
            <p className="mt-2 text-xs text-slate-500">Analyzing sends this resume to the app and saves a report in its database.</p>
          </div>
        </aside>
      </div>
    </div>
    <div className="print-only"><Preview draft={draft} /></div>
  </main>;
}
