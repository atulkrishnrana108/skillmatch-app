"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2, FileSearch } from "lucide-react";
import JobCard, { type Job } from "@/components/JobCard";

export default function SavedPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/saved").then(r => r.json()).then(d => { setJobs(d.jobs || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">Saved Jobs</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Your shortlist</h1>
      <p className="mt-2 text-slate-600">Jobs you bookmarked. Apply to your strongest matches first.</p>

      {loading ? (
        <div className="mt-8 grid place-items-center rounded-3xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-extrabold">No saved jobs yet</p>
          <p className="mt-1 text-sm text-slate-500">Tap the bookmark icon on any job to save it here.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/jobs" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">Browse jobs</Link>
            <Link href="/analyze" className="flex items-center gap-1.5 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold"><FileSearch className="h-4 w-4" /> Analyze resume</Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map(j => <JobCard key={j.id} job={j} />)}
        </div>
      )}
    </main>
  );
}
