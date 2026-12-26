// The free guide answers questions locally in the browser.
export function GET() {
  return Response.json({ configured: false }, { headers: { "Cache-Control": "no-store" } });
}

export function POST() {
  return Response.json(
    { error: "Use the free SkillMatch guide for common questions." },
    { status: 410 }
  );
}
