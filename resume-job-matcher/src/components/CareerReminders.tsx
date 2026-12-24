
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readWorkspace, updateWorkspace, checkAlert } from "@/lib/career-workspace";

export default function CareerReminders() {
  const [notice,setNotice] = useState("");
  useEffect(() => {
    let active = true, busy = false;
    const sync = () => {
      const w = readWorkspace();
      const fresh = w.alerts.reduce((n,a) => n+a.newJobs.length,0);
      const today = new Date().toISOString().slice(0,10);
      const soon = new Date(Date.now()+3*86400000).toISOString().slice(0,10);
      const dates = w.applications.filter(a => !["Rejected","Withdrawn","Offer"].includes(a.status) &&
        [a.deadline,a.interview].some(d => d && d <= soon && d >= today)).length;
      if (active) setNotice([fresh ? fresh+" new listing(s)" : "", dates ? dates+" upcoming application date(s)" : ""].filter(Boolean).join(" · "));
    };
    const check = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy=true;
      try {
        for (const a of readWorkspace().alerts) {
          if (a.lastChecked && Date.now()-Date.parse(a.lastChecked)<15*60*1000) continue;
          try {
            const updated = await checkAlert(a);
            if (!active) return;
            updateWorkspace(w => ({...w,alerts:w.alerts.map(v => v.id === a.id ? updated : v)}));
          } catch { /* The dashboard offers a manual retry. */ }
        }
      } finally { busy=false; }
    };
    sync(); void check();
    const onVisible = () => { if (document.visibilityState === "visible") { sync(); void check(); } };
    const timer = window.setInterval(() => { sync(); void check(); },15*60*1000);
    window.addEventListener("skillmatch-workspace",sync); window.addEventListener("storage",sync);
    document.addEventListener("visibilitychange",onVisible);
    return () => { active=false; window.clearInterval(timer); window.removeEventListener("skillmatch-workspace",sync); window.removeEventListener("storage",sync); document.removeEventListener("visibilitychange",onVisible); };
  },[]);
  if (!notice) return null;
  return <div className="border-b border-indigo-100 bg-indigo-50 px-4 py-2 text-center text-sm text-indigo-900">
    {notice} · <Link href="/career" className="font-bold underline">Open Career Tools</Link>
  </div>;
}
