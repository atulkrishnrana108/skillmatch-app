import Link from "next/link";
import { ArrowRight, ArrowUpRight, Briefcase, Check, FileSearch, FileText, Layers, Sparkles } from "lucide-react";

const actions = [
  { href: "/analyze", title: "Analyze a resume", description: "Compare your skills with the roles you want and explore the gaps.", icon: FileSearch, action: "Start analysis", tone: "indigo" },
  { href: "/resume-builder", title: "Build a resume", description: "Create or edit a resume and download your finished PDF.", icon: FileText, action: "Open builder", tone: "violet" },
  { href: "/jobs", title: "Explore opportunities", description: "Find jobs, internships and part-time roles without uploading a resume.", icon: Briefcase, action: "Browse roles", tone: "teal" },
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="welcome-hero">
        <div className="relative z-10">
          <span className="eyebrow-pill"><Sparkles className="h-4 w-4" /> Career workspace</span>
          <h1 className="welcome-title">Find roles that fit <span>your skills.</span></h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">Check a resume, create one from scratch, or browse opportunities. Start wherever you are.</p>
          <Link href="/analyze?sample=1" className="hero-sample-link">Try a sample resume <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="preview-wrap" aria-label="Illustrative example report">
          <div className="preview-card">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-700">Example report</span>
              <span className="preview-dot" />
            </div>
            <p className="mt-3 text-xl font-extrabold text-slate-900">Frontend Intern</p>
            <p className="mt-1 text-sm text-slate-500">Skill comparison</p>
            <div className="mt-4 space-y-2">
              <div className="preview-row"><span className="preview-check"><Check className="h-4 w-4" /></span><span>React, HTML, CSS</span><b className="ml-auto text-emerald-700">Matched</b></div>
              <div className="preview-row"><span className="preview-learn">+</span><span>TypeScript</span><b className="ml-auto text-amber-700">To learn</b></div>
            </div>
          </div>
        </div>
      </section>
      <section className="mt-9" aria-labelledby="start-heading">
        <p className="section-kicker">Your starting points</p>
        <h2 id="start-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Choose what to do</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {actions.map(({ href, title, description, icon: Icon, action, tone }) => (
            <article key={href} className="action-card">
              <span className={`action-icon action-icon-${tone}`}><Icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{description}</p>
              <Link href={href} className="card-action">{action} <ArrowUpRight className="h-4 w-4" /></Link>
            </article>
          ))}
        </div>
      </section>
      <details className="more-tools">
        <summary className="cursor-pointer font-extrabold text-slate-800"><Layers className="mr-2 inline h-5 w-5 text-indigo-600" /> More career tools</summary>
        <div className="mt-4 flex flex-wrap gap-2">
          {[["Job description match", "/jd-match"], ["Career tools", "/career"], ["Saved jobs", "/saved"], ["Analysis history", "/history"]].map(([label, href]) =>
            <Link key={href} href={href} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700">{label}</Link>)}
        </div>
      </details>
    </main>
  );
}
