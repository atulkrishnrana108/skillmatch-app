export interface HeroSkillBadge {
  id: string;
  name: string;
  category: string;
  level: number;
  verified: boolean;
  matchImpact: string;
}

export interface HeroExperienceItem {
  role: string;
  company: string;
  period: string;
  highlight: string;
}

export interface HeroResumeData {
  fullName: string;
  title: string;
  location: string;
  atsScore: number;
  yearsExperience: number;
  summary: string;
  skills: HeroSkillBadge[];
  experiences: HeroExperienceItem[];
}

export interface HeroJobMatch {
  id: number;
  title: string;
  company: string;
  companyMonogram: string;
  location: string;
  workMode: string;
  salaryRange: string;
  matchScore: number;
  matchedSkills: string[];
  impactSummary: string;
}

export interface SkillMatchHero3DProps {
  /** Live active resume data from SkillMatch (falls back to curated showcase profile) */
  resume?: HeroResumeData;
  /** Live top-matched jobs to cycle inside the glowing Job-Match Card */
  jobMatches?: HeroJobMatch[];
  /** Currently highlighted skill name synced with workspace */
  highlightedSkill?: string | null;
  /** Callback when user clicks a skill badge inside the 3D scene */
  onSelectSkill?: (skillName: string) => void;
  /** Callback when user clicks "Inspect Match" on the glowing Job-Match Card */
  onInspectJob?: (jobId: number) => void;
  /** Optional className for container sizing */
  className?: string;
}

export const DEFAULT_HERO_RESUME: HeroResumeData = {
  fullName: "Maya Lin",
  title: "Senior Full-Stack & AI Product Engineer",
  location: "San Francisco, CA · Remote",
  atsScore: 95,
  yearsExperience: 6,
  summary:
    "Product-minded senior engineer with 6+ years architecting Next.js & TypeScript SaaS platforms, AI-assisted workflows, and high-craft design systems.",
  skills: [
    {
      id: "ts",
      name: "TypeScript",
      category: "Frontend",
      level: 96,
      verified: true,
      matchImpact: "+16% match weight",
    },
    {
      id: "react",
      name: "React",
      category: "Frontend",
      level: 95,
      verified: true,
      matchImpact: "+15% match weight",
    },
    {
      id: "nextjs",
      name: "Next.js",
      category: "Frontend",
      level: 94,
      verified: true,
      matchImpact: "+14% match weight",
    },
    {
      id: "postgres",
      name: "PostgreSQL",
      category: "Backend",
      level: 90,
      verified: true,
      matchImpact: "+13% match weight",
    },
    {
      id: "ai",
      name: "AI / LLM Engineering",
      category: "Data & AI",
      level: 89,
      verified: true,
      matchImpact: "+18% match weight",
    },
    {
      id: "sysdesign",
      name: "System Design",
      category: "Backend",
      level: 88,
      verified: true,
      matchImpact: "+12% match weight",
    },
  ],
  experiences: [
    {
      role: "Senior Full-Stack Engineer",
      company: "Veridian Cloud",
      period: "2023 – Present",
      highlight:
        "Led real-time resume intelligence pipeline, boosting interview conversion by 34%.",
    },
    {
      role: "Product Software Engineer",
      company: "Northstar Labs",
      period: "2020 – 2023",
      highlight:
        "Built accessible component architecture adopted across 6 engineering squads.",
    },
  ],
};

export const DEFAULT_HERO_JOBS: HeroJobMatch[] = [
  {
    id: 1,
    title: "Staff Product Engineer, AI Careers",
    company: "Lumina Talent",
    companyMonogram: "LT",
    location: "San Francisco, CA",
    workMode: "Remote",
    salaryRange: "$195k – $235k",
    matchScore: 96,
    matchedSkills: ["TypeScript", "Next.js", "PostgreSQL", "AI / LLM"],
    impactSummary: "All 5 required skills verified · Top 5% candidate signal.",
  },
  {
    id: 2,
    title: "Principal Design Engineer",
    company: "Atelier Cloud",
    companyMonogram: "AC",
    location: "Seattle, WA",
    workMode: "Remote",
    salaryRange: "$190k – $230k",
    matchScore: 93,
    matchedSkills: ["React", "TypeScript", "Design Systems"],
    impactSummary: "Matches 5/5 core skills · High design-engineering alignment.",
  },
  {
    id: 3,
    title: "Senior Full-Stack Engineer",
    company: "Kestrel AI",
    companyMonogram: "KA",
    location: "New York, NY",
    workMode: "Hybrid",
    salaryRange: "$180k – $215k",
    matchScore: 91,
    matchedSkills: ["Node.js", "PostgreSQL", "System Design"],
    impactSummary: "Strong architecture match across full-stack requirements.",
  },
];
