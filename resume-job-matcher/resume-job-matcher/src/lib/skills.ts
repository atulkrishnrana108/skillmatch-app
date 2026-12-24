import { resumeSections, extractExperienceMonths, extractProjectTitles } from "./resume-extraction";
export { extractExperienceMonths } from "./resume-extraction";
export const SKILL_DB: Record<string, string[]> = {
  Frontend: [
    "React", "Next.js", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Vue.js", "Angular", "Svelte",
    "Redux", "Zustand", "React Query", "Framer Motion", "Three.js", "GSAP", "Webpack", "Vite", "Responsive Design", "Git", "GitHub", "VS Code",
    "UI/UX", "Figma", "Storybook", "PWA", "WebSockets", "GraphQL", "REST API",
  ],
  Backend: [
    "Node.js", "Python", "C", "Java", "Go", "Rust", "C#", ".NET", "PHP", "Laravel", "Django", "Flask", "FastAPI",
    "Express", "NestJS", "Spring Boot", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "Prisma",
    "Drizzle ORM", "GraphQL", "Microservices", "Kafka", "RabbitMQ", "Docker", "Kubernetes",
  ],
  Mobile: [
    "React Native", "Flutter", "Swift", "Kotlin", "Android", "iOS", "Expo", "Jetpack Compose", "SwiftUI",
  ],
  DevOps: [
    "AWS", "Azure", "Google Cloud", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD", "GitHub Actions",
    "Jenkins", "Ansible", "Linux", "Nginx", "Monitoring", "Prometheus", "Grafana", "Serverless",
  ],
  Data: [
    "SQL", "Python", "Pandas", "NumPy", "Scikit-learn", "Matplotlib", "Seaborn", "Streamlit", "Ollama", "Hugging Face", "Generative AI", "Prompt engineering", "AI agents", "TensorFlow", "PyTorch", "Machine Learning", "Deep Learning",
    "Data Analysis", "Power BI", "Tableau", "Excel", "Spark", "Hadoop", "Airflow", "dbt", "ETL",
    "Statistics", "NLP", "Computer Vision", "LLM", "OpenAI", "LangChain",
  ],
  Design: [
    "Figma", "Adobe XD", "Sketch", "Illustrator", "Photoshop", "UI Design", "UX Research", "Prototyping",
    "Design Systems", "Motion Design", "Branding", "Wireframing", "User Testing",
  ],
  Product: [
    "Product Management", "Agile", "Scrum", "Jira", "Roadmapping", "A/B Testing", "Analytics", "User Stories",
    "Stakeholder Management", "OKRs",
  ],
  Testing: [
    "Jest", "Cypress", "Playwright", "Selenium", "Pytest", "Unit Testing", "E2E Testing", "Test Automation",
    "Manual Testing", "API Testing", "Postman",
  ],
  Business: [
    "Accounting", "Bookkeeping", "Financial Reporting", "Financial Modeling", "Taxation", "Payroll", "QuickBooks",
    "Tally", "SAP", "Budgeting", "Sales", "Marketing", "Digital Marketing", "SEO", "Content Writing",
    "Copywriting", "Google Analytics", "CRM", "Salesforce", "Customer Service", "Recruitment", "Human Resources",
    "Supply Chain", "Logistics", "Inventory Management", "Project Management", "Research", "Teaching",
    "Lesson Planning", "Patient Care", "Nursing", "Clinical Research", "Quality Control", "AutoCAD", "SolidWorks",
    "Data Entry", "Microsoft Office", "Communication", "Leadership"
  ],
  Soft: [
    "Communication", "Leadership", "Teamwork", "Problem Solving", "Time Management", "Adaptability",
    "Mentoring", "Presentation", "Critical Thinking",
  ],
  Languages: [
    "English", "Spanish", "French", "German", "Hindi", "Mandarin", "Arabic", "Portuguese",
  ],
};

export const ALL_SKILLS = Array.from(new Set(Object.values(SKILL_DB).flat())).sort();

export const SKILL_TO_CATEGORY: Record<string, string> = {};
for (const [cat, skills] of Object.entries(SKILL_DB)) {
  for (const s of skills) SKILL_TO_CATEGORY[s] = cat;
}

export function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  const skillsSection = resumeSections(text).skills.join("\n").toLowerCase();
  const found = new Set<string>();
  const generic = new Set(["Monitoring", "Prototyping", "Go"]);
  for (const skill of ALL_SKILLS) {
    if (skill === "C") continue;
    const needle = skill.toLowerCase();
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("(^|[^a-z0-9])" + escaped + "([^a-z0-9]|$)", "i");
    if (re.test(lower) && (!generic.has(skill) || re.test(skillsSection))) found.add(skill);
  }
  if (/(^|[^a-z0-9])c(?![+#a-z0-9])/i.test(text)) found.add("C");
  if (/(^|[^a-z0-9])c\+\+([^a-z0-9]|$)/i.test(text)) found.add("C++");
  if (/(^|[^a-z0-9])c#([^a-z0-9]|$)/i.test(text)) found.add("C#");
  if (/\b(?:sklearn|scikit learn)\b/i.test(text)) found.add("Scikit-learn");
  if (/\bdata analytics\b/i.test(text)) found.add("Data Analysis");
  if (/\bpostgres\b/i.test(text)) found.add("PostgreSQL");
  if (/\bnodejs\b/i.test(text)) found.add("Node.js");
  return Array.from(found).sort();
}

export function extractExperienceYears(text: string): number { return Math.floor(extractExperienceMonths(text) / 12); }

export function extractEducation(text: string): string | null {
  const degree = /(?:^|[^a-z0-9])(?:bachelor(?:'s)?|master(?:'s)?|b\.?tech|m\.?tech|b\.?sc|m\.?sc|b\.?des|m\.?des|mba|ph\.?d|bca|mca|diploma|degree)(?=$|[^a-z0-9])/i;
  const institution = /\b(?:university|college|institute|school of)\b/i;
  const clean = (lines: string[]) => lines.map(l => l.trim()).filter(l => l.length > 3 && !/@|https?:|www\./i.test(l));
  const section = clean(resumeSections(text).education);
  const degreeLine = section.find(l => degree.test(l));
  const institutionLine = section.find(l => institution.test(l));
  if (degreeLine && institutionLine && degreeLine !== institutionLine) {
    return [degreeLine, institutionLine].join(" · ").slice(0, 160);
  }
  const selected = degreeLine || institutionLine || clean(text.split(/\r?\n/)).find(l => degree.test(l) || institution.test(l));
  return selected ? selected.slice(0, 160) : null;
}

export function extractProjects(text: string): string[] { return extractProjectTitles(text); }

export function detectRole(text: string, skills: string[]): string {
  const lower = text.toLowerCase();
  const professionalTitles: [RegExp, string][] = [
    [/\b(accountant|bookkeeper|auditor)\b/i, "Accountant"],
    [/\b(registered nurse|staff nurse|nurse)\b/i, "Nurse"],
    [/\b(teacher|educator|lecturer)\b/i, "Teacher"],
    [/\b(digital marketing|marketing specialist|marketing manager)\b/i, "Marketing Specialist"],
    [/\b(sales representative|sales executive|sales manager)\b/i, "Sales Representative"],
    [/\b(human resources|hr specialist|recruiter)\b/i, "Human Resources"],
    [/\b(financial analyst|finance analyst)\b/i, "Financial Analyst"],
    [/\b(logistics|supply chain) (?:manager|analyst|coordinator)\b/i, "Logistics Coordinator"],
    [/\b(civil engineer|mechanical engineer|electrical engineer|architect)\b/i, ""],
    [/\b(project manager|customer support specialist|graphic designer|pharmacist|chef)\b/i, ""],
  ];
  for (const line of text.split(/\r?\n/).slice(0, 8)) {
    for (const [pattern, label] of professionalTitles) {
      const match = line.match(pattern);
      if (match) return label || match[0].replace(/\b\w/g, c => c.toUpperCase());
    }
  }
  if (/\b(student|undergraduate|b\.?tech)\b/i.test(text) && /\bAI\s*(?:&|and|\/)\s*ML\b|artificial intelligence|machine learning/i.test(text)) return "AI/ML Student";
  const titles: [RegExp, string][] = [
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:full[ -]?stack)(?:\s+(?:developer|engineer))\b/i, "Full-Stack Developer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:front[ -]?end)(?:\s+(?:developer|engineer))\b/i, "Frontend Developer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:back[ -]?end)(?:\s+(?:developer|engineer))\b/i, "Backend Developer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*data analyst\b/i, "Data Analyst"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*data scien(?:tist|ce)\b/i, "Data Scientist"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:product designer|(?:ui\s*[/&]\s*ux|ux\s*[/&]\s*ui|ui|ux) designer)\b/i, "UI/UX Designer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:devops engineer)\b/i, "DevOps Engineer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:mobile developer|android developer|ios developer)\b/i, "Mobile Developer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:product manager)\b/i, "Product Manager"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*(?:qa engineer|quality assurance engineer)\b/i, "QA Engineer"],
    [/^(?:(?:junior|senior|associate|lead|principal|graduate)\s+)*software (?:engineer|developer)\b/i, "Software Engineer"],
  ];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !/@|https?:/i.test(l));
  // Prefer a stated title in the header or summary over a count of tools.
  for (const line of lines.slice(0, 6)) {
    const title = titles.find(([pattern]) => pattern.test(line));
    if (title) return title[1];
  }
  for (const line of resumeSections(text).experience) {
    const title = titles.find(([pattern]) => pattern.test(line.trim()));
    if (title) return title[1];
  }
  const roleScores: Record<string, number> = {
    "Frontend Developer": 0,
    "Backend Developer": 0,
    "Full-Stack Developer": 0,
    "Mobile Developer": 0,
    "Data Scientist": 0,
    "Data Analyst": 0,
    "DevOps Engineer": 0,
    "UI/UX Designer": 0,
    "Product Manager": 0,
    "QA Engineer": 0,
    "Software Engineer": 0,
  };
  const frontendSkills = SKILL_DB.Frontend;
  const backendSkills = SKILL_DB.Backend;
  const mobileSkills = SKILL_DB.Mobile;
  const dataSkills = SKILL_DB.Data;
  const devopsSkills = SKILL_DB.DevOps;
  const designSkills = SKILL_DB.Design;

  const count = (arr: string[]) => skills.filter(s => arr.includes(s)).length;
  roleScores["Frontend Developer"] = count(frontendSkills) * 2 + (lower.includes("frontend") ? 5 : 0) + (lower.includes("front-end") ? 5 : 0);
  roleScores["Backend Developer"] = count(backendSkills) * 2 + (lower.includes("backend") ? 5 : 0) + (lower.includes("back-end") ? 5 : 0);
  roleScores["Full-Stack Developer"] = Math.min(count(frontendSkills), count(backendSkills)) * 3 + (lower.includes("full-stack") || lower.includes("full stack") ? 6 : 0);
  roleScores["Mobile Developer"] = count(mobileSkills) * 3 + (lower.includes("mobile") || lower.includes("android") || lower.includes("ios") ? 4 : 0);
  roleScores["Data Scientist"] = count(dataSkills) * 2 + (lower.includes("data scientist") || lower.includes("machine learning") ? 5 : 0);
  roleScores["Data Analyst"] = count(dataSkills) + (lower.includes("data analyst") ? 5 : 0);
  roleScores["DevOps Engineer"] = count(devopsSkills) * 2 + (lower.includes("devops") ? 6 : 0);
  roleScores["UI/UX Designer"] = count(designSkills) * 2 + (lower.includes("designer") || lower.includes("ui/ux") ? 5 : 0);
  roleScores["Product Manager"] = count(SKILL_DB.Product) * 2 + (lower.includes("product manager") ? 6 : 0);
  roleScores["QA Engineer"] = count(SKILL_DB.Testing) * 2 + (lower.includes("qa") || lower.includes("tester") ? 5 : 0);
  roleScores["Software Engineer"] = skills.length * 0.5 + (lower.includes("software engineer") || lower.includes("developer") ? 3 : 0);

  const sorted = Object.entries(roleScores).sort((a, b) => b[1] - a[1]);
  return sorted[0][1] > 0 ? sorted[0][0] : "Software Engineer";
}

export function calculateAtsScore(opts: {
  skills: string[];
  experienceYears: number;
  education: string | null;
  projects: string[];
  textLength: number;
}): number {
  let score = 0;
  // Skills coverage (max 35)
  score += Math.min(35, opts.skills.length * 3.5);
  // Experience (max 20)
  score += Math.min(20, opts.experienceYears * 4);
  // Education (max 15)
  if (opts.education) score += 15;
  // Projects (max 20)
  score += Math.min(20, opts.projects.length * 5);
  // Resume length / completeness (max 10)
  if (opts.textLength > 800) score += 10;
  else if (opts.textLength > 400) score += 7;
  else if (opts.textLength > 150) score += 4;
  else score += 1;
  return Math.min(98, Math.max(12, Math.round(score)));
}

export const PROJECT_SUGGESTIONS: Record<string, { title: string; desc: string; skills: string[]; difficulty: string }[]> = {
  "Data Analyst": [
    { title: "Customer Cohort Analysis", desc: "Use SQL to group customers by signup month and build a retention dashboard with clear definitions.", skills: ["SQL", "Power BI", "Data Analysis"], difficulty: "Intermediate" },
    { title: "Sales Data Quality Monitor", desc: "Clean a public sales dataset, document missing values and publish a report on data quality and trends.", skills: ["Python", "Pandas", "Excel"], difficulty: "Beginner" },
  ],
  "Frontend Developer": [
    { title: "E-commerce Dashboard", desc: "Build a responsive store with cart, filters, checkout and payment UI using React + Tailwind.", skills: ["React", "TypeScript", "Tailwind CSS", "REST API"], difficulty: "Intermediate" },
    { title: "Real-time Chat App", desc: "WebSockets chat with rooms, typing indicators and file sharing.", skills: ["React", "WebSockets", "Node.js"], difficulty: "Intermediate" },
    { title: "Portfolio with CMS", desc: "Next.js portfolio with MDX blog, SEO and analytics.", skills: ["Next.js", "TypeScript", "Framer Motion"], difficulty: "Beginner" },
  ],
  "Backend Developer": [
    { title: "REST API with Auth", desc: "Auth, RBAC, rate limiting, Postgres + Redis caching and full test coverage.", skills: ["Node.js", "PostgreSQL", "Redis", "Docker"], difficulty: "Intermediate" },
    { title: "Microservices Demo", desc: "Split a monolith into 3 services with Kafka events and API gateway.", skills: ["Microservices", "Kafka", "Docker", "Kubernetes"], difficulty: "Advanced" },
    { title: "Real-time Notifications", desc: "WebSocket + email/SMS queue with retry and delivery tracking.", skills: ["Node.js", "Redis", "RabbitMQ"], difficulty: "Intermediate" },
  ],
  "Full-Stack Developer": [
    { title: "SaaS Starter Kit", desc: "Auth, billing, dashboard, team invites — deploy end-to-end on AWS.", skills: ["Next.js", "PostgreSQL", "AWS", "Stripe"], difficulty: "Advanced" },
    { title: "Job Board Platform", desc: "Post jobs, apply, track applications with search & filters.", skills: ["React", "Node.js", "PostgreSQL", "Elasticsearch"], difficulty: "Intermediate" },
  ],
  "Data Scientist": [
    { title: "Churn Prediction Model", desc: "EDA, feature engineering, XGBoost + SHAP explainability, deployed API.", skills: ["Python", "Machine Learning", "Pandas", "FastAPI"], difficulty: "Advanced" },
    { title: "NLP Sentiment Pipeline", desc: "Fine-tune BERT for product reviews, batch inference with Spark.", skills: ["Python", "NLP", "PyTorch", "Spark"], difficulty: "Advanced" },
  ],
  "UI/UX Designer": [
    { title: "Fintech App Redesign", desc: "End-to-end case study: research, wireframes, prototype, usability test.", skills: ["Figma", "UX Research", "Prototyping", "Design Systems"], difficulty: "Intermediate" },
    { title: "Design System Kit", desc: "Tokens, components, docs and Figma library used by 3 teams.", skills: ["Figma", "Design Systems", "Prototyping"], difficulty: "Intermediate" },
  ],
  "DevOps Engineer": [
    { title: "K8s Homelab", desc: "Terraform + EKS, GitOps with ArgoCD, observability stack.", skills: ["Kubernetes", "Terraform", "AWS", "CI/CD"], difficulty: "Advanced" },
    { title: "CI/CD Pipeline", desc: "Multi-stage pipeline with canary deploys and rollback.", skills: ["CI/CD", "Docker", "GitHub Actions"], difficulty: "Intermediate" },
  ],
  "AI/ML Student": [
    { title: "Forecasting Evaluation Dashboard", desc: "Compare forecasting models on a public dataset using time-based validation and show error metrics in a Streamlit dashboard.", skills: ["Python", "Pandas", "Scikit-learn", "Streamlit"], difficulty: "Intermediate" },
    { title: "Document Assistant Evaluation", desc: "Extend a document assistant with a small test set, retrieval quality measures and a comparison of model responses.", skills: ["Python", "LLM", "Prompt engineering"], difficulty: "Intermediate" },
    { title: "Deploy a Prediction API", desc: "Package a trained model behind an API, validate inputs and document how to reproduce predictions.", skills: ["Python", "FastAPI", "Docker"], difficulty: "Intermediate" },
  ],
  default: [
    { title: "End-to-End Product", desc: "Ship a small product from idea to deployed users with analytics.", skills: ["React", "Node.js", "PostgreSQL", "Docker"], difficulty: "Intermediate" },
    { title: "Open Source Contribution", desc: "Fix issues, add tests and docs to a popular repo.", skills: ["Git", "Testing", "Communication"], difficulty: "Beginner" },
    { title: "System Design Write-up", desc: "Design a URL shortener / feed system with diagrams and trade-offs.", skills: ["System Design", "PostgreSQL", "Redis"], difficulty: "Intermediate" },
  ],
};

export const SAMPLE_RESUME = `Alex Carter — Full-Stack Developer
alex.carter@email.com | +1 555 010 2030 | San Francisco, CA | github.com/alexcarter

SUMMARY
Full-stack developer with 3 years of experience building web apps with React, Node.js and PostgreSQL. Passionate about clean UI and scalable APIs.

EXPERIENCE
Software Developer — TechFlow Inc. (2021 - Present)
- Built React + TypeScript dashboard used by 20k users, improved load time by 40%
- Developed Node.js REST API with Express, PostgreSQL and Redis caching
- Implemented CI/CD with GitHub Actions and Docker, reduced deploy time by 60%
- Worked with GraphQL and WebSockets for real-time features

Frontend Developer — StartupLab (2020 - 2021)
- Created responsive UI with Tailwind CSS and Framer Motion
- Integrated REST API and React Query for data fetching

PROJECTS
- E-commerce Dashboard: React, TypeScript, Tailwind CSS, Stripe checkout
- Real-time Chat App: React, WebSockets, Node.js, Redis
- Job Board Platform: Next.js, PostgreSQL, Prisma, deployed on AWS

SKILLS
React, Next.js, TypeScript, JavaScript, Tailwind CSS, Node.js, Express, PostgreSQL, MongoDB, Redis, GraphQL, REST API, Docker, AWS, Git, CI/CD, Jest, Figma

EDUCATION
B.Tech in Computer Science — Stanford University (2016 - 2020)
`;

export function projectSuggestionsFor(role: string) {
  if (PROJECT_SUGGESTIONS[role]) return PROJECT_SUGGESTIONS[role];
  const make = (title: string, desc: string, skills: string[]) => ({ title, desc, skills, difficulty: "Beginner" });
  if (/account|finance|financial|bookkeep|audit/i.test(role)) return [
    make("Financial Statement Practice", "Prepare a sample income statement and balance sheet using fictional transactions. Explain your assumptions.", ["Accounting", "Financial Reporting"]),
    make("Budget Variance Review", "Compare a fictional budget with actual spending and summarize the main differences.", ["Budgeting", "Excel"])
  ];
  if (/nurs|clinical|health|patient|pharmac/i.test(role)) return [
    make("Patient Education Plan", "Create a clear educational handout for a fictional patient and have a qualified professional review it.", ["Patient Care", "Communication"]),
    make("Clinical Quality Review", "Summarize a published quality improvement case and its measured outcomes.", ["Clinical Research", "Quality Control"])
  ];
  if (/teach|educat|lectur/i.test(role)) return [
    make("Lesson Plan Portfolio", "Design a lesson with learning goals, activities and a simple assessment.", ["Teaching", "Lesson Planning"])
  ];
  if (/market|sales|content|copywrit/i.test(role)) return [
    make("Campaign Brief", "Create a sample campaign with an audience, message, channel plan and measurable goals.", ["Marketing", "Communication"]),
    make("Customer Research Summary", "Analyze a fictional customer survey and present actionable findings.", ["Research", "Analytics"])
  ];
  if (/developer|engineer|software|data|devops|design|product|qa|machine learning|ai\/ml/i.test(role)) return PROJECT_SUGGESTIONS.default;
  return [make("Role Case Study", "Choose a realistic example from your field, document your approach and summarize the outcome. Use fictional or public information.", ["Communication", "Research"])];
}
