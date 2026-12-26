"use client";

import { Check, Palette, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ACCENT_KEY, ACCENT_PRESETS, DEFAULT_ACCENT, applyAccent, readAccent, saveAccent } from "@/lib/theme-accent";

export default function ColorPicker() {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(DEFAULT_ACCENT);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function sync() {
      const next = readAccent();
      setColor(next);
      applyAccent(next);
    }
    function storage(e: StorageEvent) { if (e.key === ACCENT_KEY || e.key === null) sync(); }
    sync();
    window.addEventListener("storage", storage);
    return () => window.removeEventListener("storage", storage);
  }, []);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) { if (!box.current?.contains(e.target as Node)) setOpen(false); }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  function choose(next: string) { setColor(next); saveAccent(next); }
  return <div ref={box} className="relative">
    <button ref={trigger} type="button" aria-label="Choose accent color" aria-expanded={open} aria-controls="accent-picker"
      title="Choose accent color" onClick={() => setOpen(!open)}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100">
      <Palette className="h-5 w-5" />
    </button>
    {open && <section id="accent-picker" aria-label="Color settings"
      className="accent-picker absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-extrabold text-slate-900">Choose a color</h2>
        <button type="button" aria-label="Close color settings" onClick={() => { setOpen(false); trigger.current?.focus(); }}
          className="rounded-lg p-1 text-slate-600"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Personalize SkillMatch on this browser.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {ACCENT_PRESETS.map(p => <button key={p.color} type="button" aria-pressed={color === p.color} onClick={() => choose(p.color)}
          className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 p-2 text-xs font-bold text-slate-700">
          <span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ backgroundColor: p.color }}>
            {color === p.color && <Check className="h-4 w-4" />}
          </span>{p.name}
        </button>)}
      </div>
      <label className="mt-4 flex items-center justify-between gap-2 text-sm font-bold text-slate-700">
        Custom color
        <span className="flex items-center gap-2">
          <span className="font-mono text-xs">{color}</span>
          <input type="color" value={color} onChange={e => choose(e.target.value)} aria-label="Custom accent color" className="accent-color-input" />
        </span>
      </label>
      <button type="button" onClick={() => choose(DEFAULT_ACCENT)} className="mt-3 text-xs font-bold text-indigo-700 underline">Reset to default</button>
    </section>}
  </div>;
}
