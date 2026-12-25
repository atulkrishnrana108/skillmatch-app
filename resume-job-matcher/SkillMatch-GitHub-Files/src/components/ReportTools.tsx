"use client";

import { useEffect, useState } from "react";
import type { AssistantReport } from "@/lib/report-assistant";
import GuideChat from "@/components/GuideChat";

type Review = { id: string; reviewer: string; rating: number; feedback: string; createdAt: string };

export function ReportChat({ report }: { report: AssistantReport }) {
  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-extrabold">Report assistant</h2>
      <div className="mt-4"><GuideChat report={report} page="/results" /></div>
    </section>
  );
}

export function ReportReviews({ id }: { id: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [reviewer, setReviewer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/analyses/${id}/reviews`).then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => { if (active) setReviews(d.reviews || []); })
      .catch(() => { if (active) setMessage("Reviews could not be loaded."); });
    return () => { active = false; };
  }, [id]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating || !feedback.trim()) { setMessage("Choose stars and write feedback first."); return; }
    setSaving(true); setMessage("");
    try {
      const r = await fetch(`/api/analyses/${id}/reviews`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rating, reviewer, feedback }) });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Could not save review.");
      setReviews(old => [d.review, ...old]); setRating(0); setReviewer(""); setFeedback(""); setMessage("Review saved.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save review."); }
    finally { setSaving(false); }
  }
  async function share() {
    const url = window.location.origin + window.location.pathname + "#reviews";
    setShareUrl(url);
    try { await navigator.clipboard.writeText(url); setMessage("Report link copied."); }
    catch { setMessage("Copy the report link below."); }
  }
  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-extrabold">Report reviews</h2>
      <p className="mt-1 text-sm text-slate-500">Readers of this report can leave a rating and feedback. Sharing the link gives access to the report and its reviews. A localhost link only works on this computer.</p>
      <button type="button" onClick={share} className="mt-3 rounded-full border border-indigo-200 px-4 py-2 text-sm font-bold text-indigo-700">Copy report link</button>
      {shareUrl && <input readOnly aria-label="Report link" value={shareUrl} onFocus={e => e.target.select()} className="mt-2 block w-full rounded-lg border p-2 text-sm" />}
      <form onSubmit={submit} className="mt-5 space-y-3">
        <div role="group" aria-label="Star rating" className="flex gap-1">
          {[1,2,3,4,5].map(n => <button key={n} type="button" aria-label={`${n} stars`} aria-pressed={n === rating} onClick={() => setRating(n)} className={`rounded-lg px-2 text-2xl ${n <= rating ? "text-amber-500" : "text-slate-300"}`}>★</button>)}
        </div>
        <input value={reviewer} onChange={e => setReviewer(e.target.value)} maxLength={60} placeholder="Name (optional)" aria-label="Reviewer name" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
        <textarea value={feedback} onChange={e => setFeedback(e.target.value)} maxLength={1000} required placeholder="What worked well or could improve?" aria-label="Review feedback" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
        <button disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white disabled:opacity-50">{saving ? "Saving…" : "Submit review"}</button>
      </form>
      {message && <p role="status" className="mt-3 text-sm text-indigo-700">{message}</p>}
      <h3 className="mt-6 font-extrabold">Recent reviews ({reviews.length})</h3>
      {reviews.length === 0 && <p className="mt-2 text-sm text-slate-500">No reviews yet.</p>}
      <div className="mt-3 space-y-2">{reviews.map(r => <article key={r.id} className="rounded-xl bg-slate-50 p-3"><p className="font-bold">{r.reviewer} <span className="text-amber-600">{"★".repeat(r.rating)}</span></p><p className="whitespace-pre-wrap text-sm text-slate-700">{r.feedback}</p></article>)}</div>
    </section>
  );
}
