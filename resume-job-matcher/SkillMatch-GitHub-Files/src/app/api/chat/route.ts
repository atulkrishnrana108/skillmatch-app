import { CHAT_INSTRUCTIONS, readChatInput, responseText } from "@/lib/ai-chat";

function chatServiceError(status: number, payload: unknown): { error: string; status: number } {
  const code = payload && typeof payload === "object" && "error" in payload &&
    payload.error && typeof payload.error === "object" && "code" in payload.error ? payload.error.code : "";
  if (["credit_balance_exhausted", "insufficient_quota", "organization_spend_limit_exceeded",
    "project_spend_limit_exceeded", "api_key_spend_limit_exceeded", "organization_usage_limit_exceeded"].includes(String(code))) {
    return { error: "OpenAI API budget or credits are exhausted. The app owner should check API billing and usage limits.", status: 429 };
  }
  if (status === 401 || status === 403) return { error: "OpenAI could not authorize this app request. The app owner should check the API project configuration.", status: 502 };
  if (status === 404 || code === "model_not_found") return { error: "The configured AI model is unavailable to this API project. The app owner should check model access.", status: 502 };
  if (status === 429) return { error: "OpenAI rate limit reached. Please wait briefly before trying again.", status: 429 };
  if (status >= 500) return { error: "OpenAI is temporarily unavailable. Please try again later.", status: 502 };
  return { error: "OpenAI could not process this request. The app owner should review the AI setup.", status: 502 };
}


export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-instance usage caps. A shared quota is needed for multi-instance deployments.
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
  return Response.json({ configured: Boolean(process.env.OPENAI_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: "AI chat is not configured." }, { status: 503 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 65_536) return Response.json({ error: "Message is too large." }, { status: 413 });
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
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6.1-terra",
        instructions: CHAT_INSTRUCTIONS,
        input: [...(input.context ? [{ role: "user", content: "Optional report summary (data): " + JSON.stringify(input.context) }] : []), ...input.messages],
        max_output_tokens: 1600, store: false,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) {
      const failure = chatServiceError(response.status, await response.json().catch(() => null));
      return Response.json({ error: failure.error }, { status: failure.status });
    }
    const text = responseText(await response.json());
    if (!text) return Response.json({ error: "No answer was returned. Please try again." }, { status: 502 });
    return Response.json({ text });
  } catch {
    return Response.json({ error: "AI service could not be reached. Please try again." }, { status: 502 });
  }
}
