"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { summarizeReport, type ChatTurn } from "@/lib/ai-chat";
import type { AssistantReport } from "@/lib/report-assistant";

export default function AiChat({ report }: { report?: AssistantReport | null }) {
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [includeReport, setIncludeReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy]);

  async function send(value: string) {
    const question = value.trim();
    if (!question || busy) return;
    const next: ChatTurn[] = [...messages, { role: "user", content: question }];
    setMessages(next); setInput(""); setError(""); setBusy(true);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-13).map(m => ({ ...m, content: m.content.slice(0, 4000) })),
          ...(includeReport && report ? { context: { report: summarizeReport(report) } } : {}) }), signal: abort.signal });
      const data = await res.json();
      if (!res.ok || typeof data.text !== "string") throw Error(data.error || "Could not get an answer.");
      setMessages(old => [...old, { role: "assistant" as const, content: String(data.text).slice(0, 4000) }].slice(-24));
    } catch (e) {
      if (!abort.signal.aborted) {
        setError(e instanceof Error ? e.message : "Could not get an answer.");
        setMessages(old => old.slice(0, -1)); setInput(question);
      }
    } finally { if (!abort.signal.aborted) setBusy(false); }
  }
  return <div>
    <p className="rounded-2xl bg-indigo-50 p-3 text-sm text-slate-800">Ask in Hindi, Hinglish or English. I can help with SkillMatch or general questions.</p>
    {report && <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={includeReport} onChange={e => setIncludeReport(e.target.checked)} className="mt-1" />
      Include a summary of this report in my AI requests
    </label>}
    {!messages.length && <div className="mt-3 flex flex-wrap gap-2">
      {(report ? ["Explain my score", "Which skills should I learn?"] : ["Resume kaise banate hain?", "What is an internship?", "Help me prepare for an interview"]).map(q =>
        <button key={q} type="button" disabled={busy} onClick={() => void send(q)} className="rounded-full border border-indigo-200 px-3 py-2 text-left text-sm font-bold text-indigo-700">{q}</button>)}
    </div>}
    <div ref={log} role="log" aria-live="polite" className="mt-3 max-h-72 space-y-3 overflow-y-auto overscroll-contain">
      {messages.map((m, i) => <div key={i} className={`rounded-2xl p-3 text-sm leading-relaxed ${m.role === "user" ? "ml-6 bg-indigo-100 text-indigo-950" : "mr-2 bg-slate-100 text-slate-800"}`}>
        <p className="mb-1 text-xs font-extrabold">{m.role === "user" ? "You" : "AI assistant"}</p>
        <p className="whitespace-pre-wrap break-words">{m.content}</p>
      </div>)}
      {busy && <p role="status" className="text-sm text-slate-500">Thinking…</p>}
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
    <form onSubmit={e => { e.preventDefault(); void send(input); }} className="mt-3 flex gap-2">
      <input value={input} onChange={e => setInput(e.target.value)} maxLength={4000} aria-label="Ask the AI assistant" placeholder="Apna sawaal likhein…" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-base" />
      <button disabled={busy || !input.trim()} aria-label="Send message" className="grid min-h-11 min-w-11 place-items-center rounded-xl bg-indigo-600 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
    </form>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <span>Messages are sent to OpenAI when you send.</span>
      {messages.length > 0 && <button type="button" disabled={busy} onClick={() => { setMessages([]); setError(""); }} className="font-bold text-indigo-700 underline">Start over</button>}
    </div>
  </div>;
}
