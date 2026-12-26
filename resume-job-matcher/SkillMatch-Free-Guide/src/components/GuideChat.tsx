"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { detectGuideLanguage, detectGuideTopic, guideDetail, guideStep, guideTitle, type GuideLanguage, type Topic } from "@/lib/guide-chat";
import { answerGuideFaq } from "@/lib/guide-faq";
import type { AssistantReport } from "@/lib/report-assistant";

const generalTopics: Topic[] = ["upload", "build", "jobs", "internship", "score"];
const reportTopics: Topic[] = ["score", "skills", "match", "projects", "pdf"];
const labels = {
  en: { intro: "Tell me what you want to do. We can go one step at a time.", placeholder: "Type your question…", send: "Send", next: "Next step", open: "Open page", you: "You", assistant: "Guide", step: "Step", reset: "Start over", language: "Language", fallback: "I didn’t catch that. Choose a topic below or describe what you want to do.", done: "You can try these steps now or choose another topic." },
  hi: { intro: "बताएँ आप क्या करना चाहते हैं। हम एक-एक कदम चलेंगे।", placeholder: "अपना सवाल लिखें…", send: "भेजें", next: "अगला कदम", open: "पेज खोलें", you: "आप", assistant: "सहायक", step: "कदम", reset: "फिर शुरू करें", language: "भाषा", fallback: "समझ नहीं आया। नीचे विषय चुनें या अपना सवाल लिखें।", done: "अब इन कदमों को आज़माएँ या दूसरा विषय चुनें।" },
  hinglish: { intro: "Aap kya karna chahte hain? Hum ek-ek step mein chalenge.", placeholder: "Apna sawaal likhein…", send: "Bhejein", next: "Agla step", open: "Page kholein", you: "Aap", assistant: "Guide", step: "Step", reset: "Phir shuru karein", language: "Language", fallback: "Sawaal samajh nahi aaya. Neeche topic chunein ya batayein kya karna hai.", done: "Ab ye steps try karein ya doosra topic chunein." },
};
type Message = { from: "you" | "guide"; text: string; topic?: Topic; step?: number; total?: number; path?: string };
const moreLabels = { en: "Explain more", hi: "और समझाएँ", hinglish: "Aur samjhao" };
const buildLink = { en: "Open resume builder", hi: "रिज़्यूमे बिल्डर खोलें", hinglish: "Resume builder kholein" };
const commonQuestions = {
  en: ["What is an internship?", "How do I prepare for an interview?", "What is ATS?"],
  hi: ["इंटर्नशिप क्या है?", "इंटरव्यू की तैयारी कैसे करें?", "ATS क्या है?"],
  hinglish: ["Internship kya hoti hai?", "Interview ki taiyari kaise karein?", "ATS kya hai?"],
};

export default function GuideChat({ report, page = "/" }: { report?: AssistantReport | null; page?: string }) {
  return <GuidedHelp report={report} page={page} />;
}

function GuidedHelp({ report, page = "/" }: { report?: AssistantReport | null; page?: string }) {
  const [language, setLanguage] = useState<GuideLanguage>("auto");
  const [detected, setDetected] = useState<"en" | "hi" | "hinglish">("en");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [progress, setProgress] = useState<{topic: Topic; step: number} | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const lang = language === "auto" ? detected : language;
  const l = labels[lang];
  const topics = report ? reportTopics : page.startsWith("/jobs") ? ["jobs", "internship", "parttime", "upload", "build"] as Topic[] : generalTopics;
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages]);

  function respond(topic: Topic, step: number, question?: string) {
    const result = guideStep(topic, step, lang, report);
    setProgress({ topic, step: result.step });
    setMessages(old => [...old, ...(question ? [{from: "you" as const, text: question}] : []),
      {from: "guide" as const, ...result, topic}].slice(-30));
  }
  function ask(value: string) {
    const q = value.trim().slice(0, 500);
    if (!q) return;
    const next = /^(next|continue|aage|agla|next step|aage batao|अगला|आगे|जारी रखें)[.!?\s]*$/i.test(q);
    const detectedLanguage = language === "auto" ? (next ? detected : detectGuideLanguage(q)) : language;
    if (language === "auto") setDetected(detectedLanguage);
    const answer = next ? null : answerGuideFaq(q, detectedLanguage);
    if (answer) {
      setProgress(null);
      setMessages(old => [...old, {from: "you" as const, text: q}, {from: "guide" as const, text: answer}].slice(-30));
      setInput("");
      return;
    }
    const topic = next && progress ? progress.topic : detectGuideTopic(q);
    if (topic) {
      const step = next && progress ? progress.step + 1 : 0;
      const result = guideStep(topic, step, detectedLanguage, report);
      setProgress({ topic, step: result.step });
      setMessages(old => [...old, {from: "you" as const, text: q}, {from: "guide" as const, ...result, topic}].slice(-30));
    } else {
      setMessages(old => [...old, {from: "you" as const, text: q}, {from: "guide" as const, text: labels[detectedLanguage].fallback}].slice(-30));
    }
    setInput("");
  }
  function selectTopic(topic: Topic) { respond(topic, 0, guideTitle(topic, lang)); }
  return <div className="guide-chat">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="text-xs font-bold text-slate-600">{l.language}
        <select value={language} onChange={e => setLanguage(e.target.value as GuideLanguage)} className="ml-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800">
          <option value="auto">Auto</option><option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
        </select>
      </label>
      {messages.length > 0 && <button type="button" onClick={() => { setMessages([]); setProgress(null); setInput(""); }} className="text-xs font-bold text-indigo-700 underline">{l.reset}</button>}
    </div>
    <p className="mt-3 rounded-2xl bg-indigo-50 p-3 text-sm leading-relaxed text-slate-800">{l.intro}</p>
    {!report && messages.length === 0 && <div className="mt-3 flex flex-wrap gap-2">
      {commonQuestions[lang].map(q => <button type="button" key={q} onClick={() => ask(q)} className="rounded-full border border-indigo-200 bg-white px-3 py-2 text-left text-sm font-bold text-indigo-800 hover:bg-indigo-50">{q}</button>)}
    </div>}
    <div className="mt-3 flex flex-wrap gap-2">
      {topics.map(t => <button type="button" key={t} onClick={() => selectTopic(t)} className="rounded-full border border-indigo-200 bg-white px-3 py-2 text-left text-sm font-bold text-indigo-800 hover:bg-indigo-50">{guideTitle(t, lang)}</button>)}
    </div>
    <div ref={log} role="log" aria-live="polite" aria-relevant="additions" className="mt-3 max-h-72 space-y-3 overflow-y-auto overscroll-contain">
      {messages.map((m, i) => <div key={i} className={`rounded-2xl p-3 text-sm leading-relaxed ${m.from === "you" ? "ml-6 bg-indigo-100 text-indigo-950" : "mr-2 bg-slate-100 text-slate-800"}`}>
        <p className="mb-1 text-xs font-extrabold">{m.from === "you" ? l.you : l.assistant}{m.total && m.step !== undefined ? ` · ${l.step} ${m.step + 1}/${m.total}` : ""}</p>
        <p>{m.text}</p>
        {m.from === "guide" && m.topic && i === messages.length - 1 && <div className="mt-2 flex flex-wrap gap-2">
          {m.path && <Link href={m.path} className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 font-bold text-indigo-700"><BookOpen className="h-4 w-4" /> {m.topic === "build" ? buildLink[lang] : l.open}</Link>}
          {m.step !== undefined && m.total !== undefined && m.step + 1 < m.total && <button type="button" onClick={() => respond(m.topic!, (m.step || 0) + 1)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 font-bold text-white">{l.next} <ArrowRight className="h-4 w-4" /></button>}
          <button type="button" onClick={() => setMessages(old => [...old, {from: "guide", text: guideDetail(m.topic!, lang, report)}].slice(-30) as Message[])} className="rounded-lg bg-white px-3 py-2 font-bold text-indigo-700">{moreLabels[lang]}</button>
        </div>}
        {m.from === "guide" && m.total && m.step === m.total - 1 && i === messages.length - 1 && <p className="mt-2 text-xs text-slate-600">{l.done}</p>}
      </div>)}
    </div>
    <form onSubmit={e => { e.preventDefault(); ask(input); }} className="mt-3 flex gap-2">
      <input value={input} onChange={e => setInput(e.target.value)} maxLength={500} aria-label={l.placeholder} placeholder={l.placeholder} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-base" />
      <button disabled={!input.trim()} aria-label={l.send} className="grid min-h-11 min-w-11 place-items-center rounded-xl bg-indigo-600 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
    </form>
    <p className="mt-2 text-xs text-slate-500">Free guide · Common questions and SkillMatch help</p>
  </div>;
}
