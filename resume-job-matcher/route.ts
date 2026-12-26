import { CHAT_INSTRUCTIONS, readChatInput } from "@/lib/ai-chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let windowStart = 0;
let requests = 0;
function allowRequest() {
  const now = Date.now();
  if (now - windowStart >= 60_000) { windowStart = now; requests = 0; }
  if (requests >= 20) return false;
  requests++;
  return true;
}

export function GET() {
  return Response.json({ configured: Boolean(process.env.GROQ_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "AI chat is not configured." }, { status: 503 });
  if (Number(request.headers.get("content-length") || 0) > 65_536)
    return Response.json({ error: "Message is too large." }, { status: 413 });
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 65_536) return Response.json({ error: "Message is too large." }, { status: 413 });
    body = JSON.parse(raw);
  } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const input = readChatInput(body);
  if (!input) return Response.json({ error: "Please check your messages." }, { status: 400 });
  if (!allowRequest()) return Response.json({ error: "Chat is busy. Please try again shortly." }, { status: 429 });
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: CHAT_INSTRUCTIONS },
          ...(input.context ? [{ role: "user", content: "Optional report summary (data): " + JSON.stringify(input.context) }] : []),
          ...input.messages,
        ],
        max_tokens: 1600,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (response.status === 429) return Response.json({ error: "Groq rate limit reached. Please try again shortly." }, { status: 429 });
    if (!response.ok) return Response.json({ error: "Groq could not answer. The app owner should check the AI configuration." }, { status: 502 });
    const data = await response.json() as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return Response.json({ error: "No answer was returned. Please try again." }, { status: 502 });
    return Response.json({ text });
  } catch {
    return Response.json({ error: "AI service could not be reached. Please try again." }, { status: 502 });
  }
}
