
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readWorkspace, emptyWorkspace, updateWorkspace, STATUSES, uid, checkAlert, interviewQuestions, answerFeedback, coverLetter, downloadText, improvementTips, learningSteps, type Workspace, type Alert, type ApplicationStatus, type Portfolio } from "@/lib/career-workspace";
import { readDraft, draftToText, type ResumeDraft } from "@/lib/resume-builder";
import { extractSkills } from "@/lib/skills";

const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const button = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50";
const panel = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
const tabs = ["Dashboard","Applications","Alerts","Resume versions","Interview practice","Cover letter","Resume improvements","Salary insights","Portfolio"] as const;
type Tab = typeof tabs[number];

export default function CareerPage() {
  const [w,setW] = useState<Workspace>(emptyWorkspace);
  const [tab,setTab] = useState<Tab>("Dashboard");
  const [message,setMessage] = useState("");
  const [checking,setChecking] = useState(false);
  const [title,setTitle] = useState("");
  const [company,setCompany] = useState("");
  const [skills,setSkills] = useState("");
  const [requirements,setRequirements] = useState("");
  const [name,setName] = useState("");
  const [evidence,setEvidence] = useState("");
  const [letter,setLetter] = useState("");
  const [question,setQuestion] = useState(0);
  const [answer,setAnswer] = useState("");
  const [feedback,setFeedback] = useState<string[]>([]);
  const [market,setMarket] = useState("");
  const [marketMessage,setMarketMessage] = useState("");
  const [salarySources,setSalarySources] = useState<{title:string;url:string;source:string}[]>([]);
  const [resumeText,setResumeText] = useState("");
  const [roadmapSkill,setRoadmapSkill] = useState("");
  const [reminderCutoff,setReminderCutoff] = useState("");
  useEffect(() => {
    let active = true;
    const sync = () => setW(readWorkspace());
    queueMicrotask(() => {
      if (!active) return;
      const saved = readWorkspace();
      setW(saved);
      setReminderCutoff(new Date(Date.now()+3*86400000).toISOString().slice(0,10));
      if (saved.selectedJob) { setTitle(saved.selectedJob.title); setCompany(saved.selectedJob.company); setRequirements(saved.selectedJob.requiredSkills.join(", ")); }
      if (saved.versions[0]) { setName(saved.versions[0].draft.name); setResumeText(JSON.stringify(saved.versions[0].draft)); setSkills(saved.versions[0].draft.skills); }
    });
    window.addEventListener("skillmatch-workspace",sync); window.addEventListener("storage",sync);
    return () => { active = false; window.removeEventListener("skillmatch-workspace",sync); window.removeEventListener("storage",sync); };
  },[]);
  async function refreshAlerts(quiet=false) {
    const alerts = readWorkspace().alerts;
    if (!alerts.length) return;
    setChecking(true);
    try {
      for (const a of alerts) {
        try { const updated = await checkAlert(a); updateWorkspace(x => ({...x,alerts:x.alerts.map(v => v.id === a.id ? updated : v)})); }
        catch { updateWorkspace(x => ({...x,alerts:x.alerts.map(v => v.id === a.id ? {...v,error:"Could not check this search."} : v)})); }
      }
      if (!quiet) setMessage("Saved searches checked.");
    } finally { setChecking(false); }
  }
  function changeTab(t: Tab) { setTab(t); setMessage(""); }
  function updateApplication(id: string, patch: Partial<Workspace["applications"][number]>) {
    updateWorkspace(x => ({...x,applications:x.applications.map(a => a.job.id === id ? {...a,...patch,updated:new Date().toISOString()} : a)}));
  }
  const due = w.applications.filter(a => a.interview || a.deadline).sort((a,b) => (a.interview || a.deadline).localeCompare(b.interview || b.deadline));
  const skillList = skills.split(",").map(s => s.trim()).filter(Boolean);
  const roleSkills = requirements.split(",").map(s => s.trim()).filter(Boolean);
  const questions = interviewQuestions(title,roleSkills);
  let draft: ResumeDraft | null = null;
  try { draft = readDraft(JSON.parse(resumeText)); } catch {}
  const portfolio = w.portfolio;
  function setPortfolio(key: keyof Portfolio, value: string) {
    updateWorkspace(x => ({...x,portfolio:{...x.portfolio,[key]:value}}));
  }
  function exportPortfolio() {
    const escape = (v: string) => v.replace(/[&<>"']/g,c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
    const section = (label: string,v: string) => v.trim() ? "<section><h2>"+label+"</h2><p>"+escape(v).replace(/\n/g,"<br>")+"</p></section>" : "";
    downloadText("portfolio.html",'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+escape(portfolio.name || "Portfolio")+'</title><style>body{font:16px/1.6 system-ui;max-width:760px;margin:40px auto;padding:20px;color:#172033}h1,h2{color:#3730a3}section{border-top:1px solid #ddd;margin-top:20px}</style><h1>'+escape(portfolio.name)+'</h1><p>'+escape(portfolio.headline)+'</p>'+section("About",portfolio.bio)+section("Projects",portfolio.projects)+section("Certificates",portfolio.certificates)+section("Links",portfolio.links)+"</html>","text/html");
  }
  async function salarySearch() {
    setMarketMessage("Loading…"); setMarket(""); setSalarySources([]);
    try {
      const r = await fetch("/api/live-jobs?" + new URLSearchParams({q:title}));
      if (!r.ok) throw Error();
      const d = await r.json();
      const values: Record<string,number[]> = {};
      for (const j of d.jobs || []) if (j.currency && j.salaryMin && j.salaryMax) {
        (values[j.currency] ||= []).push((j.salaryMin+j.salaryMax)/2);
      }
      setSalarySources((d.jobs || []).filter((j: {currency:string;salaryMin:number;salaryMax:number;applicationUrl:string}) => j.currency && j.salaryMin && j.salaryMax && j.applicationUrl)
        .slice(0,10).map((j: {title:string;applicationUrl:string;sourceName:string}) => ({title:j.title,url:j.applicationUrl,source:j.sourceName || "Listing"})));
      const lines = Object.entries(values).map(([currency,nums]) => {
        nums.sort((a,b) => a-b); const mid = Math.floor(nums.length/2);
        const median = nums.length%2 ? nums[mid] : (nums[mid-1]+nums[mid])/2;
        return currency+" "+Math.round(median).toLocaleString()+" / year median midpoint ("+nums.length+" listings)";
      });
      setMarket(lines.join("\n")); setMarketMessage(lines.length ? "Based on returned listings with both salary bounds. Locations may differ." : "No usable salary ranges in these results.");
    } catch { setMarketMessage("Salary listings could not be loaded."); }
  }
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-700">SkillMatch</p>
    <h1 className="mt-2 text-3xl font-extrabold">Career workspace</h1>
    <p className="mt-2 text-sm text-slate-600">Your applications, preparation and documents are saved in this browser. Export important drafts before switching devices.</p>
    <div className="my-5 flex flex-wrap gap-2">{tabs.map(t => <button key={t} onClick={() => changeTab(t)} aria-pressed={tab===t} className={tab===t ? "rounded-full bg-indigo-700 px-4 py-2 text-sm font-bold text-white" : button}>{t}</button>)}</div>
    {message && <p role="status" className="mb-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}
    {tab === "Dashboard" && <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">{[["Applications",w.applications.length,"Applications"],["Saved searches",w.alerts.length,"Alerts"],["Resume versions",w.versions.length,"Resume versions"]].map(([l,n,t]) => <button key={l} className={panel+" text-left"} onClick={() => changeTab(t as Tab)}><p className="text-2xl font-extrabold">{n}</p><p className="text-sm text-slate-600">{l}</p></button>)}</div>
      <section className={panel}><h2 className="font-extrabold">Upcoming and recorded dates</h2>
        {due.length ? due.map(a => <p key={a.job.id} className="mt-2 text-sm">{a.job.title} · {a.interview ? "Interview "+a.interview : ""} {a.deadline ? "Deadline "+a.deadline : ""}</p>) : <p className="mt-2 text-sm text-slate-500">Add dates to an application to see them here.</p>}
      </section>
      {w.selectedJob && <section className={panel}><h2 className="font-extrabold">Selected role · {w.selectedJob.title}</h2>
        <div className="mt-3 flex flex-wrap gap-2">{(["Interview practice","Cover letter","Resume improvements","Salary insights"] as Tab[]).map(t => <button key={t} className={button} onClick={() => changeTab(t)}>{t}</button>)}</div>
      </section>}
      {due.filter(a => { const date = a.interview || a.deadline; return date && reminderCutoff && date <= reminderCutoff; }).map(a =>
        <p key={a.job.id} className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Date reminder · {a.job.title} · {a.interview || a.deadline}</p>)}
      <Link href="/jobs" className={button}>Explore opportunities →</Link> <Link href="/resume-builder" className={button}>Open resume builder →</Link>
    </div>}
    {tab === "Applications" && <section className="space-y-3"><h2 className="text-xl font-extrabold">Application tracker</h2>
      {!w.applications.length && <p>Expand a job card and choose Track application to add it here. <Link href="/jobs" className="text-indigo-700 underline">Find jobs</Link></p>}
      {w.applications.map(a => <article key={a.job.id} className={panel}>
        <h3 className="font-extrabold">{a.job.title} · {a.job.company}</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Status<select className={field} value={a.status} onChange={e => updateApplication(a.job.id,{status:e.target.value as ApplicationStatus})}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="text-sm">Deadline<input type="date" className={field} value={a.deadline} onChange={e => updateApplication(a.job.id,{deadline:e.target.value})}/></label>
          <label className="text-sm">Interview date<input type="date" className={field} value={a.interview} onChange={e => updateApplication(a.job.id,{interview:e.target.value})}/></label>
        </div>
        <label className="mt-3 block text-sm">Follow-up notes<textarea className={field} value={a.notes} onChange={e => updateApplication(a.job.id,{notes:e.target.value})}/></label>
        <button className={button+" mt-2"} onClick={() => { if(confirm("Remove this application from the local tracker?")) updateWorkspace(x => ({...x,applications:x.applications.filter(v => v.job.id !== a.job.id)})); }}>Remove</button>
      </article>)}
    </section>}
    {tab === "Alerts" && <section className={panel}><h2 className="text-xl font-extrabold">Job alerts</h2>
      <p className="mt-2 text-sm text-slate-600">Save a search from Find Jobs. Checks run every 15 minutes while the app is visible. The first check establishes a baseline. Open Check now to refresh.</p>
      <button className={button+" mt-3"} disabled={checking} onClick={() => void refreshAlerts()}>{checking ? "Checking…" : "Check now"}</button> <Link href="/jobs" className={button}>Find Jobs</Link>
      {w.alerts.map(a => <div key={a.id} className="mt-4 rounded-xl bg-slate-50 p-3">
        <b>{a.query || "All roles"} · {a.country || "All countries"}</b><p className="text-xs text-slate-500">{a.types.join(", ") || "All types"} · Last checked {a.lastChecked ? new Date(a.lastChecked).toLocaleString() : "never"}</p>
        {a.error && <p className="text-sm text-amber-800">{a.error}</p>}
        {a.newJobs.map(j => <p key={j.id} className="mt-1 text-sm">{j.applicationUrl ? <a className="text-indigo-700 underline" href={j.applicationUrl} target="_blank" rel="noreferrer">{j.title} · {j.company}</a> : j.title}</p>)}
        {!!a.newJobs.length && <button className={button+" mt-2"} onClick={() => updateWorkspace(x => ({...x,alerts:x.alerts.map(v => v.id === a.id ? {...v,newJobs:[]} : v)}))}>Mark listings read</button>}
        <button className={button+" mt-2"} onClick={() => updateWorkspace(x => ({...x,alerts:x.alerts.filter(v => v.id !== a.id)}))}>Remove alert</button>
      </div>)}
    </section>}
    {tab === "Resume versions" && <section className={panel}><h2 className="text-xl font-extrabold">Resume versions</h2>
      <p className="mt-2 text-sm text-slate-600">Save named snapshots in Resume Builder. Open a version to edit it.</p>
      <Link href="/resume-builder" className={button+" mt-3"}>Open builder</Link>
      {w.versions.map(v => <div key={v.id} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3">
        <b>{v.name}</b><span className="text-xs">{new Date(v.created).toLocaleDateString()}</span>
        <Link className={button} href={"/resume-builder?version="+encodeURIComponent(v.id)}>Edit version</Link>
        <button className={button} onClick={() => downloadText("resume-version.json",JSON.stringify(v.draft,null,2),"application/json")}>Export</button>
        <button className={button} onClick={() => { if(confirm("Delete this local version?")) updateWorkspace(x => ({...x,versions:x.versions.filter(y => y.id !== v.id)})); }}>Delete</button>
      </div>)}
    </section>}
    {(tab === "Interview practice" || tab === "Cover letter" || tab === "Resume improvements" || tab === "Salary insights") && <section className={panel+" space-y-3"}>
      <h2 className="text-xl font-extrabold">{tab}</h2>
      <label className="block text-sm">Role<input className={field} value={title} onChange={e => {setTitle(e.target.value);setQuestion(0);setFeedback([]);}}/></label>
      <label className="block text-sm">Company<input className={field} value={company} onChange={e => setCompany(e.target.value)}/></label>
      <label className="block text-sm">Your skills, comma separated<input className={field} value={skills} onChange={e => setSkills(e.target.value)}/></label>
      <label className="block text-sm">Role requirements, comma separated<input className={field} value={requirements} onChange={e => setRequirements(e.target.value)}/></label>
      {tab === "Interview practice" && <>
        <p className="font-bold">Question {question+1} of {questions.length}</p><p>{questions[question]}</p>
        <textarea className={field} placeholder="Write your practice answer" value={answer} onChange={e => setAnswer(e.target.value)}/>
        <button className={button} disabled={!answer.trim()} onClick={() => setFeedback(answerFeedback(answer))}>Review answer</button>
        {feedback.map(f => <p key={f} className="text-sm text-slate-700">{f}</p>)}
        <button className={button} disabled={!answer.trim()} onClick={() => { updateWorkspace(x => ({...x,practice:[{question:questions[question],answer,date:new Date().toISOString()},...(x.practice || [])].slice(0,100)}));setMessage("Practice answer saved locally."); }}>Save practice answer</button>
        {!!w.practice?.length && <details><summary className="cursor-pointer font-bold">Saved practice answers ({w.practice.length})</summary>
          {w.practice.map((p,i) => <div key={i} className="mt-2 rounded-xl bg-slate-50 p-3 text-sm"><b>{p.question}</b><p className="whitespace-pre-wrap">{p.answer}</p></div>)}
        </details>}
        <button className={button} onClick={() => {setQuestion((question+1)%questions.length);setAnswer("");setFeedback([]);}}>Next question</button>
        <p className="text-xs text-slate-500">Practice feedback checks structure and outcomes using simple rules.</p>
      </>}
      {tab === "Cover letter" && <>
        <label className="block text-sm">Your name<input className={field} value={name} onChange={e => setName(e.target.value)}/></label>
        <label className="block text-sm">Relevant achievement<textarea className={field} value={evidence} onChange={e => setEvidence(e.target.value)}/></label>
        <button className={button} onClick={() => setLetter(coverLetter(name,title,company,skillList,evidence))}>Generate draft</button>
        <textarea rows={12} className={field} value={letter} onChange={e => setLetter(e.target.value)} placeholder="Edit your letter here"/>
        <button className={button} disabled={!letter} onClick={() => downloadText("cover-letter.txt",letter)}>Download letter</button>
      </>}
      {tab === "Resume improvements" && <>
        <label className="block text-sm">Paste resume text or use a saved version<textarea className={field} rows={6} value={resumeText} onChange={e => setResumeText(e.target.value)}/></label>
        <button className={button} onClick={() => { if(w.versions[0]) setResumeText(JSON.stringify(w.versions[0].draft)); else setMessage("Save a version in Resume Builder first."); }}>Use latest version</button>
        {resumeText && <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <p>Detected skills · {extractSkills(draft ? draftToText(draft) : resumeText).join(", ") || "None detected"}</p>
          <p className="mt-2">Review these role skills · {skillList.filter(s => !extractSkills(draft ? draftToText(draft) : resumeText).some(k => k.toLowerCase() === s.toLowerCase())).join(", ") || "No additional listed skills"}</p>
          {improvementTips(draft ? draftToText(draft) : resumeText,roleSkills).map(t => <div key={t.title} className="mt-3"><b>{t.title}</b><p>{t.action}</p></div>)}
        </div>}
        <div className="space-y-2 rounded-xl border border-slate-200 p-3">
          <h3 className="font-bold">Skill learning roadmap</h3>
          <input className={field} value={roadmapSkill} onChange={e => setRoadmapSkill(e.target.value)} placeholder="Skill to learn"/>
          <button className={button} disabled={!roadmapSkill.trim()} onClick={() => {
            const skill = roadmapSkill.trim(); updateWorkspace(x => ({...x,roadmap:[...(x.roadmap || []),...learningSteps(skill).map((step,i) => ({skill:skill+" · "+(i+1)+". "+step,done:false}))]}));setRoadmapSkill("");
          }}>Add learning plan</button>
          {(w.roadmap || []).map((r,i) => <label key={i} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={r.done} onChange={e => updateWorkspace(x => ({...x,roadmap:(x.roadmap || []).map((v,j) => i === j ? {...v,done:e.target.checked} : v)}))}/>{r.skill}</label>)}
        </div>
        <Link className={button} href="/resume-builder">Edit resume</Link>
      </>}
      {tab === "Salary insights" && <>
        <button className={button} disabled={!title.trim()} onClick={() => void salarySearch()}>Check listing salaries</button>
        <p className="whitespace-pre-wrap text-sm">{marketMessage}{"\n"}{market}</p>
        {salarySources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="block text-sm text-indigo-700 underline">{s.title} · {s.source}</a>)}
        <p className="text-xs text-slate-500">Listing ranges are estimates from the source and may not represent the wider market.</p>
      </>}
    </section>}
    {tab === "Portfolio" && <section className={panel+" space-y-3"}><h2 className="text-xl font-extrabold">Portfolio builder</h2>
      {(["name","headline","bio","projects","certificates","links"] as const).map(k => <label key={k} className="block text-sm capitalize">{k}
        {["bio","projects","certificates","links"].includes(k) ? <textarea className={field} value={portfolio[k]} onChange={e => setPortfolio(k,e.target.value)}/> : <input className={field} value={portfolio[k]} onChange={e => setPortfolio(k,e.target.value)}/>}
      </label>)}
      <button className={button} onClick={() => { const d = w.versions[0]?.draft; if(!d) {setMessage("Save a resume version first.");return;} updateWorkspace(x => ({...x,portfolio:{name:d.name,headline:d.headline,bio:d.summary,projects:d.projects.map(p => p.title+"\n"+p.details+"\n"+p.link).join("\n\n"),certificates:d.certificates.map(c => c.title+" "+c.issuer).join("\n"),links:d.links}}));setMessage("Portfolio filled from the latest version."); }}>Fill from latest resume</button>
      <button className={button} onClick={exportPortfolio}>Download portfolio HTML</button>
    </section>}
  </main>;
}
