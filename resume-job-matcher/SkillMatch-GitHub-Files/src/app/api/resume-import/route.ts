import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const form = await req.formData(), file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF, DOCX or TXT file." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Please use a file under 5 MB." }, { status: 400 });
    const name = file.name.toLowerCase(), data = Buffer.from(await file.arrayBuffer());
    let text = "";
    if (name.endsWith(".pdf")) {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data });
      try { text = (await parser.getText()).text || ""; } finally { await parser.destroy(); }
    } else if (name.endsWith(".docx")) {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer: data })).value || "";
    } else if (name.endsWith(".txt") || name.endsWith(".md")) text = data.toString("utf8");
    else return NextResponse.json({ error: "Choose a PDF, DOCX or TXT file." }, { status: 400 });
    if (!text.trim()) return NextResponse.json({ error: "No text found. Scanned PDFs need manual entry." }, { status: 422 });
    return NextResponse.json({ text: text.slice(0, 50000) });
  } catch {
    return NextResponse.json({ error: "Could not read this file. Try a text-based PDF, DOCX or TXT." }, { status: 422 });
  }
}
