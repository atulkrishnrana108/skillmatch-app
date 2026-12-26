"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, ChevronDown, FileSearch, FileText, Menu, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import ColorPicker from "@/components/ColorPicker";

const main = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Analyze", icon: FileSearch },
  { href: "/resume-builder", label: "Build resume", icon: FileText },
  { href: "/jobs", label: "Explore roles", icon: Briefcase },
];
const extra = [
  ["/jd-match", "Job description match"], ["/career", "Career tools"],
  ["/saved", "Saved jobs"], ["/history", "Analysis history"],
];

export default function Navbar() {
  const path = usePathname();
  const [mobile, setMobile] = useState(false);
  const more = useRef<HTMLDetailsElement>(null);
  const isActive = (href: string) => href === "/" ? path === "/" : path.startsWith(href);
  function close() { setMobile(false); if (more.current) more.current.open = false; }
  return (
    <header className="app-header sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" onClick={close} className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white"><Sparkles className="h-5 w-5" /></span>
          <span className="text-xl font-extrabold tracking-tight text-slate-950">SkillMatch<span className="block text-[10px] font-bold uppercase tracking-widest text-indigo-700">Career workspace</span></span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {main.map(({href, label}) => <Link key={href} href={href} onClick={close} aria-current={isActive(href) ? "page" : undefined}
            className={`rounded-full px-3 py-2 text-sm font-bold ${isActive(href) ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-100"}`}>{label}</Link>)}
          <details ref={more} className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">More <ChevronDown className="h-4 w-4" /></summary>
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
              {extra.map(([href,label]) => <Link key={href} href={href} onClick={close} className={`block rounded-xl px-3 py-2 text-sm font-semibold ${isActive(href) ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"}`}>{label}</Link>)}
            </div>
          </details>
        </nav>
        <div className="flex items-center gap-2">
          <ColorPicker />
          <ThemeToggle />
          <button type="button" aria-label={mobile ? "Close navigation" : "Open navigation"} aria-expanded={mobile} aria-controls="mobile-navigation" onClick={() => setMobile(!mobile)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 lg:hidden">{mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {mobile && <nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-navigation border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
        {[...main.map(x => [x.href,x.label]), ...extra].map(([href,label]) => <Link key={href} href={href} onClick={close} aria-current={isActive(href) ? "page" : undefined}
          className={`block rounded-xl px-3 py-2.5 text-sm font-bold ${isActive(href) ? "bg-indigo-50 text-indigo-800" : "text-slate-700"}`}>{label}</Link>)}
      </nav>}
    </header>
  );
}

type Theme = "light" | "dark";
const key = "skillmatch-theme";

function preferredTheme(): Theme {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* Storage may be unavailable. */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const next = preferredTheme();
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => { media.removeEventListener("change", sync); window.removeEventListener("storage", sync); };
  }, []);
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(key, next); } catch { /* Keep the current session usable. */ }
    setTheme(next);
  }
  return <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100">
    {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
  </button>;
}
