"use client";
import { useEffect, useState, useMemo } from "react";
import { Search, MapPin, Briefcase, SlidersHorizontal, Loader2, X } from "lucide-react";
import JobCard, { type Job } from "@/components/JobCard";
import { SECTORS, inSector } from "@/lib/job-preferences";
import { updateWorkspace, uid, checkAlert, type Alert } from "@/lib/career-workspace";
import { COUNTRIES, CITIES_BY_COUNTRY, JOB_TYPES, WORKPLACES, EXPERIENCE_LEVELS } from "@/lib/matching";

function boardLinks(query: string, city: string, country: string) {
  const location = [city, country].filter(v => v && v !== "All").join(", ");
  const linkedin = new URLSearchParams();
  const indeed = new URLSearchParams();
  const naukri = new URLSearchParams();
  if (query) { linkedin.set("keywords", query); indeed.set("q", query); naukri.set("k", query); }
  if (location) { linkedin.set("location", location); indeed.set("l", location); naukri.set("l", location); }
  const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [
    ["LinkedIn Jobs", "https://www.linkedin.com/jobs/search/?" + linkedin.toString()],
    ["Indeed", "https://www.indeed.com/jobs?" + indeed.toString()],
    ["Naukri", "https://www.naukri.com/" + (slug ? slug + "-jobs" : "jobs-in-india") + "?" + naukri.toString()],
    ["Internshala", "https://internshala.com/internships/"],
    ["National Career Service", "https://www.ncs.gov.in/"],
  ];
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const [sources, setSources] = useState<{source:string; status:string; count:number}[]>([]);
  const [selectedSource, setSelectedSource] = useState("All");
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("All");
  const [city, setCity] = useState("All");
  const [types, setTypes] = useState<string[]>([]);
  const [sector, setSector] = useState("All");
  const [alertMessage,setAlertMessage] = useState("");
  const [workplace, setWorkplace] = useState("All");
  const [level, setLevel] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const cities = useMemo(() => country === "All" ? ["All"] : (CITIES_BY_COUNTRY[country] || ["All"]), [country]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams();
      if (country !== "All") params.set("country", country);
      if (city !== "All") params.set("city", city);

      if (workplace !== "All") params.set("workplace", workplace);
      if (level !== "All") params.set("level", level);
      const query = q.trim() || (SECTORS[sector]?.[0] || "");
      if (query) params.set("q", query);
      try {
        const results = await Promise.all((types.length ? types : ["All"]).map(async t => {
          const search = new URLSearchParams(params);
          if (t !== "All") search.set("type",t);
          const res = await fetch("/api/live-jobs?" + search, { signal: controller.signal });
          if (!res.ok) throw Error();
          return res.json();
        }));
        const dataJobs: Job[] = results.flatMap(d => d.jobs || []);
        const unique = Array.from(new Map(dataJobs.map(j => [j.id,j])).values());
        const status = new Map<string,{source:string;status:string;count:number}>();
        for (const d of results) for (const source of d.sourceStatus || []) {
          const old = status.get(source.source);
          status.set(source.source,{...source,status:old?.status === "unavailable" || source.status === "unavailable" ? "unavailable" : "checked",count:(old?.count || 0)+source.count});
        }
        if (!controller.signal.aborted) {
          setJobs(unique.filter(j => (!types.length || types.includes(j.type)) && inSector([j.title,j.company,j.description,...j.requiredSkills].join(" "),sector)));
          setMessage(results[0]?.message || ""); setSources(Array.from(status.values()));
          setSelectedSource(current => current === "All" || status.has(current) ? current : "All");
        }
      } catch {
        if (!controller.signal.aborted) { setJobs([]); setSources([]); setMessage("Live jobs could not be loaded. Please try again."); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [country, city, types, sector, workplace, level, q, retry]);

  function clearAll() {
    setQ(""); setCountry("All"); setCity("All"); setTypes([]); setSector("All"); setWorkplace("All"); setLevel("All");
    setSelectedSource("All");
  }
  const visibleJobs = selectedSource === "All" ? jobs : jobs.filter(j => j.sourceName === selectedSource);

  const activeCount = [country, city, workplace, level, sector].filter(v => v !== "All").length + (q ? 1 : 0) + types.length;

  function toggleType(t: string) { setTypes(old => t === "All" ? [] : old.includes(t) ? old.filter(v => v !== t) : [...old,t]); }
  async function saveAlert() {
    const alert: Alert = {id:uid(),sector,level,query:q.trim() || SECTORS[sector]?.[0] || "",country,city,types,workplace,seen:[],lastChecked:"",newJobs:[]};
    updateWorkspace(w => ({...w,alerts:[alert,...w.alerts]}));
    setAlertMessage("Search saved. Establishing its first baseline…");
    try { const checked = await checkAlert(alert); updateWorkspace(w => ({...w,alerts:w.alerts.map(a => a.id === alert.id ? checked : a)})); setAlertMessage("Alert saved in Career Tools."); }
    catch { setAlertMessage("Alert saved. Check it later in Career Tools."); }
  }

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Sector
          <select className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm" value={sector} onChange={e => setSector(e.target.value)}>
            <option>All</option>{Object.keys(SECTORS).map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Country</label>
        <select value={country} onChange={e => { setCountry(e.target.value); setCity("All"); }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-indigo-400">
          <option value="All">All countries</option>
          {COUNTRIES.filter(c => c !== "Remote").map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">City</label>
        <input value={city === "All" ? "" : city} onChange={e => setCity(e.target.value || "All")} list="job-city-options" placeholder="All cities" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold" />
        <datalist id="job-city-options">{cities.filter(c => c !== "All").map(c => <option key={c} value={c} />)}</datalist>
      </div>
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Job type</label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["All", ...JOB_TYPES].map(t => (
            <button key={t} onClick={() => toggleType(t)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${(t === "All" ? !types.length : types.includes(t)) ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{t === "All" ? "Any" : t}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Workplace</label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["All", ...WORKPLACES].map(w => (
            <button key={w} onClick={() => setWorkplace(w)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${workplace === w ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{w === "All" ? "Any" : w}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Experience level</label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["All", ...EXPERIENCE_LEVELS].map(l => (
            <button key={l} onClick={() => setLevel(l)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${level === l ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l === "All" ? "Any level" : l}</button>
          ))}
        </div>
      </div>
      {activeCount > 0 && (
        <button onClick={clearAll} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
          <X className="h-4 w-4" /> Clear all ({activeCount})
        </button>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">Job Explorer</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Find your next role</h1>
          <p className="mt-2 text-slate-600">Explore jobs and internships without uploading a resume. Select multiple opportunity types and filter by sector.</p>
        </div>
        <span className="rounded-full bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">{visibleJobs.length} jobs found</span>
      </div>

      {/* Search bar */}
      <div className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by title, company, skill or city… e.g. React, Bangalore, Data" className="w-full rounded-full border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm font-medium shadow-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold shadow-sm lg:hidden">
          <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-[11px] text-white">{activeCount}</span>}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={() => void saveAlert()} className="rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700">Save search as alert</button>
        <span role="status" className="text-sm text-slate-600">{alertMessage}</span>
      </div>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-extrabold text-slate-900">Explore other job boards</h2>
        <p className="mt-1 text-xs text-slate-500">Open a job board in a new tab. Search and location are passed where supported. External listings are not included in the match score.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {boardLinks(q.trim() || SECTORS[sector]?.[0] || "", city, country).map(([label, href]) =>
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-indigo-200 px-3 py-2 text-xs font-bold text-indigo-700">{label} ↗</a>)}
        </div>
      </section>

      {/* Quick chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {[
          { label: "🇺🇸 USA", fn: () => { setCountry("United States"); setCity("All"); } },
          { label: "🇮🇳 India", fn: () => { setCountry("India"); setCity("All"); } },
          { label: "🇬🇧 UK", fn: () => { setCountry("United Kingdom"); setCity("All"); } },
          { label: "🌍 Remote", fn: () => setWorkplace("Remote") },
          { label: "🏠 Hybrid", fn: () => setWorkplace("Hybrid") },
          { label: "⏰ Part-time", fn: () => setTypes(["Part-time"]) },
          { label: "🎓 Internship", fn: () => setTypes(["Internship"]) },
          { label: "📄 Contract", fn: () => setTypes(["Contract"]) },
        ].map(c => (
          <button key={c.label} onClick={c.fn} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm hover:border-indigo-300 hover:text-indigo-700">{c.label}</button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-extrabold"><SlidersHorizontal className="h-4.5 w-4.5 text-indigo-600" /> Filters</h2>
            <div className="mt-4">{filterPanel}</div>
          </div>
        </aside>

        <div>
          {showFilters && (
            <div className="mb-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:hidden">{filterPanel}</div>
          )}
          {!loading && sources.length > 0 && <div className="mb-3 flex flex-wrap gap-2" aria-label="Job source status">
            <button type="button" aria-pressed={selectedSource === "All"} onClick={() => setSelectedSource("All")} className={"rounded-full px-3 py-1.5 text-xs font-bold " + (selectedSource === "All" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700")}>All sources</button>
            {sources.map(s => <button type="button" key={s.source} disabled={s.status === "unavailable"} aria-pressed={selectedSource === s.source} onClick={() => setSelectedSource(s.source)} className={"rounded-full px-3 py-1.5 text-xs font-bold " + (s.status === "unavailable" ? "bg-amber-100 text-amber-900" : selectedSource === s.source ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700")}>
              {s.source} · {s.status === "unavailable" ? "Unavailable" : s.count + " matches"}
            </button>)}
            <button type="button" onClick={() => setRetry(n => n+1)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-indigo-700">Retry sources</button>
          </div>}
          {message && !loading && <p role="status" className="mb-4 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}
          {loading ? (
            <div className="grid place-items-center rounded-3xl border border-slate-200 bg-white py-20">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <p className="mt-3 text-sm font-semibold text-slate-500">Searching jobs…</p>
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-extrabold">No jobs match those filters</p>
              <p className="mt-1 text-sm text-slate-500">Try clearing filters or searching a broader term.</p>
              <button onClick={clearAll} className="mt-4 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">Clear filters</button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {visibleJobs.map(j => <JobCard key={j.id} job={j} />)}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
