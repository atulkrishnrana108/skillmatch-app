type Section = "experience" | "projects" | "skills" | "summary" | "education" | "other";

function sectionHeading(line: string): Section | null {
  const s = line.trim().replace(/^#+\s*/, "").replace(/[:：]\s*$/, "").toLowerCase();
  if (/^(work |professional |relevant |employment |internship )?experience$|^employment history$|^internships$/.test(s)) return "experience";
  if (/^(selected |personal |academic |key |relevant )?projects$|^project experience$/.test(s)) return "projects";
  if (/^(technical |key |core |professional )?skills$|^technologies$|^technical expertise$/.test(s)) return "skills";
  if (/^(professional |career |personal )?summary$|^profile$|^objective$|^about me$/.test(s)) return "summary";
  if (/^education$|^academic background$|^qualifications$/.test(s)) return "education";
  if (/^(startup engagement|interests|certifications|awards|achievements|languages|publications|volunteering|activities|references|additional information)$/.test(s)) return "other";
  return null;
}

export function resumeSections(text: string): Record<Section, string[]> {
  const sections: Record<Section, string[]> = { experience: [], projects: [], skills: [], summary: [], education: [], other: [] };
  let current: Section = "other";
  for (const line of text.split(/\r?\n/)) {
    const heading = sectionHeading(line);
    if (heading) { current = heading; continue; }
    sections[current].push(line);
  }
  return sections;
}

const monthNames = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function monthIndex(name: string) { return monthNames.indexOf(name.toLowerCase().slice(0, 3)); }

export function extractExperienceMonths(text: string, now = new Date()): number {
  const sections = resumeSections(text);
  const work = sections.experience.join("\n");
  const explicit = (work + "\n" + sections.summary.join("\n")).match(/\b(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|relevant\s+|work\s+)?experience\b/i);
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const month = "(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
  const year = "(19\\d{2}|20\\d{2})";
  const sep = "\\s*(?:[-–—]|\\bto\\b)\\s*";
  const re = new RegExp("\\b(?:" + month + "\\.?\\s+)?(" + year.slice(1,-1) + ")" + sep + "(?:(?:" + month + "\\.?\\s+)?(" + year.slice(1,-1) + ")|(present|current|now))\\b", "gi");
  const months = new Set<number>();
  function addRange(start: number, end: number) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start > current) return;
    for (let m = start; m < Math.min(end, current + 1) && m - start < 600; m++) months.add(m);
  }
  let match: RegExpExecArray | null;
  while ((match = re.exec(work)) !== null) {
    const start = Number(match[2]) * 12 + (match[1] ? monthIndex(match[1]) : 0);
    const end = match[5] ? current + 1 : Number(match[4]) * 12 + (match[3] ? monthIndex(match[3]) + 1 : 0);
    addRange(start, end);
  }
  const sharedYear = new RegExp("\\b" + month + "\\.?\\s*(?:[-–—]|to)\\s*" + month + "\\.?\\s+(" + year.slice(1,-1) + ")\\b", "gi");
  while ((match = sharedYear.exec(work)) !== null) {
    const first = monthIndex(match[1]), last = monthIndex(match[2]);
    const y = Number(match[3]);
    addRange((y - (first > last ? 1 : 0)) * 12 + first, y * 12 + last + 1);
  }
  if (months.size) return months.size;
  return explicit ? Math.min(360, Math.floor(Number(explicit[1]) * 12)) : 0;
}

export function extractProjectTitles(text: string): string[] {
  const lines = resumeSections(text).projects.map(l => l.trim()).filter(Boolean);
  const titles: string[] = [];
  for (const line of lines) {
    const bullet = /^[-*•]\s+/.test(line);
    const clean = line.replace(/^[-*•]\s+/, "");
    const hasSeparator = /[·|]|\s+—\s+|:\s+/.test(clean);
    const title = clean.split(/\s*[·|]\s*|\s+—\s+|:\s+/)[0].trim();
    const looksLikeSentence = /[.!?]$/.test(title) || /^(built|developed|created|designed|directed|directing|integrated|planned|defined|includes|includes|includes|worked|implemented|includes|a tool|the tool)\b/i.test(title);
    if (title.length < 3 || title.length > 75 || looksLikeSentence) continue;
    if (!hasSeparator && (bullet || title.split(/\s+/).length > 6 || /[,;]|\b(with|using|that|for)\b/i.test(title))) continue;
    if (hasSeparator || !bullet) {
      if (!titles.some(t => t.toLowerCase() === title.toLowerCase())) titles.push(title);
    }
  }
  return titles.slice(0, 20);
}
