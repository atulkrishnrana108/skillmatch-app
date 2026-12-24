import { SKILL_TO_CATEGORY, extractSkills } from "./skills";

export function extractSkillsFromText(text: string): string[] { return extractSkills(text); }

export function jdMatch(resumeSkills: string[], jdText: string) {
  const jdSkills = extractSkillsFromText(jdText);
  const resumeSet = new Set(resumeSkills.map(s => s.toLowerCase()));
  const matched = jdSkills.filter(s => resumeSet.has(s.toLowerCase()));
  const missing = jdSkills.filter(s => !resumeSet.has(s.toLowerCase()));
  const extra = resumeSkills.filter(s => !jdSkills.some(j => j.toLowerCase() === s.toLowerCase()));

  const score = jdSkills.length ? Math.round((matched.length / jdSkills.length) * 100) : 0;
  const verdict = score >= 80 ? "Excellent — you meet almost all JD requirements. Apply with confidence!" :
    score >= 60 ? "Strong match — add 1-2 missing skills and apply." :
    score >= 40 ? "Good potential — focus on the missing skills below." :
    score >= 20 ? "Stretch role — upskill first, then apply." :
    "Low match — this JD needs different skills. Try another role or learn fundamentals.";

  return { jdSkills, matched, missing, extra, score, verdict };
}

export function estimateSalary(opts: {
  skills: string[];
  experienceYears: number;
  country: string | null;
  city: string | null;
  role: string;
}) {
  // Base by role
  const roleBase: Record<string, number> = {
    "Frontend Developer": 85000,
    "Backend Developer": 95000,
    "Full-Stack Developer": 100000,
    "Mobile Developer": 90000,
    "Data Scientist": 110000,
    "Data Analyst": 70000,
    "DevOps Engineer": 105000,
    "UI/UX Designer": 80000,
    "Product Manager": 115000,
    "QA Engineer": 75000,
    "Software Engineer": 95000,
  };
  let base = roleBase[opts.role] || 90000;
  // Experience multiplier
  const expMult = 1 + Math.min(0.6, opts.experienceYears * 0.08);
  base *= expMult;
  // Skill premium: each skill above 5 adds 1.5%
  base *= 1 + Math.max(0, opts.skills.length - 5) * 0.015;
  // Country multiplier (USD equivalent)
  const countryMult: Record<string, number> = {
    "United States": 1.0,
    "United Kingdom": 0.78,
    "Germany": 0.82,
    "Canada": 0.85,
    "Australia": 0.88,
    "Netherlands": 0.80,
    "Singapore": 0.92,
    "United Arab Emirates": 0.95,
    "India": 0.28,
    "Japan": 0.65,
    "France": 0.75,
    "Brazil": 0.35,
    "Remote": 0.90,
  };
  const mult = countryMult[opts.country || "United States"] || 0.85;
  const usd = Math.round(base * mult);
  const low = Math.round(usd * 0.85);
  const high = Math.round(usd * 1.2);
  const currencyMap: Record<string, string> = {
    "United States": "USD", "United Kingdom": "GBP", "Germany": "EUR", "Canada": "CAD",
    "Australia": "AUD", "Netherlands": "EUR", "Singapore": "SGD", "United Arab Emirates": "AED",
    "India": "INR", "Japan": "JPY", "France": "EUR", "Brazil": "BRL", "Remote": "USD",
  };
  const currency = currencyMap[opts.country || "United States"] || "USD";
  // Convert for INR/JPY/BRL display
  let displayLow = low, displayHigh = high;
  if (currency === "INR") { displayLow = Math.round(low * 82); displayHigh = Math.round(high * 82); }
  if (currency === "JPY") { displayLow = Math.round(low * 150); displayHigh = Math.round(high * 150); }
  if (currency === "BRL") { displayLow = Math.round(low * 5.1); displayHigh = Math.round(high * 5.1); }
  if (currency === "GBP") { displayLow = Math.round(low * 0.79); displayHigh = Math.round(high * 0.79); }
  if (currency === "EUR") { displayLow = Math.round(low * 0.92); displayHigh = Math.round(high * 0.92); }
  if (currency === "CAD") { displayLow = Math.round(low * 1.36); displayHigh = Math.round(high * 1.36); }
  if (currency === "AUD") { displayLow = Math.round(low * 1.52); displayHigh = Math.round(high * 1.52); }
  if (currency === "SGD") { displayLow = Math.round(low * 1.34); displayHigh = Math.round(high * 1.34); }
  if (currency === "AED") { displayLow = Math.round(low * 3.67); displayHigh = Math.round(high * 3.67); }

  return { low: displayLow, high: displayHigh, currency, usdLow: low, usdHigh: high, country: opts.country || "United States", city: opts.city || "Remote" };
}

export function generateSuggestions(opts: {
  skills: string[];
  experienceYears: number;
  education: string | null;
  projects: string[];
  atsScore: number;
  role: string;
}) {
  const suggestions: { title: string; desc: string; impact: string; priority: "High" | "Medium" | "Low" }[] = [];

  if (opts.skills.length < 8) {
    suggestions.push({
      title: "Add more technical skills",
      desc: `You have ${opts.skills.length} skills detected. Top resumes for ${opts.role} list 12–18 skills. Add tools you actually use — ATS scans for keywords.`,
      impact: "+8–12 ATS points",
      priority: "High",
    });
  }
  if (opts.projects.length < 2) {
    suggestions.push({
      title: "Add 2–3 deployed projects",
      desc: "Projects prove you can ship. Add GitHub links + live demos. Example: 'E-commerce Dashboard — React, TypeScript, deployed on Vercel'.",
      impact: "+10–15 ATS points",
      priority: "High",
    });
  }
  if (!opts.education) {
    suggestions.push({
      title: "Add education section",
      desc: "Even if self-taught, add certifications, bootcamps or relevant coursework. Recruiters filter by education.",
      impact: "+5 ATS points",
      priority: "Medium",
    });
  }
  if (opts.experienceYears === 0) {
    suggestions.push({
      title: "Highlight internships & freelance",
      desc: "No full-time experience? Add internships, freelance, open-source and personal projects with dates and outcomes.",
      impact: "Unlocks Entry roles",
      priority: "High",
    });
  }
  // Category gaps
  const cats = new Set(opts.skills.map(s => SKILL_TO_CATEGORY[s]).filter(Boolean));
  if (!cats.has("DevOps") && (opts.role.includes("Full") || opts.role.includes("Backend"))) {
    suggestions.push({
      title: "Add DevOps basics (Docker + CI/CD)",
      desc: "Most backend/full-stack JDs ask for Docker & CI/CD. Add a project deployed with Docker + GitHub Actions.",
      impact: "Unlocks 40% more roles",
      priority: "Medium",
    });
  }
  if (!cats.has("Testing") && opts.skills.length > 5) {
    suggestions.push({
      title: "Add testing skills (Jest / Cypress)",
      desc: "Testing is a differentiator. Add 'Unit tested with Jest — 85% coverage' to a project bullet.",
      impact: "+4 ATS points",
      priority: "Low",
    });
  }
  suggestions.push({
    title: "Quantify every bullet",
    desc: "Replace 'built dashboard' with 'built React dashboard for 20k users, cut load time 40%'. Numbers = credibility.",
    impact: "2× more callbacks",
    priority: "High",
  });
  suggestions.push({
    title: "Mirror JD keywords",
    desc: "Copy exact skill names from the job description (e.g. 'Next.js' not 'NextJS'). ATS is literal.",
    impact: "Passes ATS filters",
    priority: "Medium",
  });

  return suggestions.slice(0, 6);
}

export function generateCoverLetter(opts: {
  role: string;
  skills: string[];
  experienceYears: number;
  jobTitle?: string;
  company?: string;
}) {
  const topSkills = opts.skills.slice(0, 5).join(", ");
  const jobLine = opts.jobTitle && opts.company ? `the ${opts.jobTitle} role at ${opts.company}` : `your ${opts.role} role`;
  return `Dear Hiring Manager,

I am excited to apply for ${jobLine}. With ${opts.experienceYears} year${opts.experienceYears === 1 ? "" : "s"} of experience as a ${opts.role} and hands-on skills in ${topSkills || "modern web technologies"}, I bring both technical depth and a product mindset.

In my recent work, I have shipped production features end-to-end — from designing APIs and databases to building responsive UIs and deploying with CI/CD. I focus on clean code, measurable impact, and collaborating closely with design and product.

I am particularly drawn to your team because of your focus on quality and growth. I would love the opportunity to contribute, learn from experienced engineers, and help build products users love.

Thank you for your consideration. I look forward to speaking with you.

Best regards,
[Your Name]
[Your Email] · [Your Phone] · [GitHub/LinkedIn]`;
}

export function atsBreakdown(opts: {
  skills: string[];
  experienceYears: number;
  education: string | null;
  projects: string[];
  textLength: number;
}) {
  const skillsScore = Math.min(35, opts.skills.length * 3.5);
  const expScore = Math.min(20, opts.experienceYears * 4);
  const eduScore = opts.education ? 15 : 0;
  const projScore = Math.min(20, opts.projects.length * 5);
  const lenScore = opts.textLength > 800 ? 10 : opts.textLength > 400 ? 7 : opts.textLength > 150 ? 4 : 1;
  return [
    { label: "Skills coverage", score: Math.round(skillsScore), max: 35, hint: `${opts.skills.length} skills found — aim for 12+` },
    { label: "Experience", score: Math.round(expScore), max: 20, hint: `${opts.experienceYears} yrs detected` },
    { label: "Projects", score: Math.round(projScore), max: 20, hint: `${opts.projects.length} projects — aim for 3` },
    { label: "Education", score: Math.round(eduScore), max: 15, hint: opts.education ? "Education found ✓" : "Add education section" },
    { label: "Completeness", score: Math.round(lenScore), max: 10, hint: "Resume length & structure" },
  ];
}

export function categoryBreakdown(skills: string[]) {
  const map = new Map<string, number>();
  for (const s of skills) {
    const cat = SKILL_TO_CATEGORY[s] || "General";
    map.set(cat, (map.get(cat) || 0) + 1);
  }
  const total = skills.length || 1;
  return Array.from(map.entries())
    .map(([category, count]) => ({ category, count, pct: Math.round((count / total) * 100) }))
    .sort((a, b) => b.count - a.count);
}
