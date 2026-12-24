const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
require.extensions[".ts"] = (module, file) => {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  module._compile(code, file);
};
const { extractSkills, extractProjects, detectRole, extractEducation } = require("../src/lib/skills.ts");
const { extractExperienceMonths } = require("../src/lib/resume-extraction.ts");
const now = new Date("2030-01-01T00:00:00Z");
const resume = [
  "Computer Science AI & ML Student", "Summary", "AI-assisted product development",
  "Education", "B.Tech Expected 2029", "Experience",
  "AI Intern, X · June – July 2026", "Data Intern, Y · May – July 2026",
  "Projects", "LectureGPT · Python, Streamlit", "Directed development of an assistant.",
  "Mock IPL · React, TypeScript", "Built a simulator.",
  "Jarvis · Python", "Includes voice commands.",
  "Gesture OS · Python", "Built a prototype.",
  "Skills", "Python, React, TypeScript, C++, Java",
  "Interests", "Trading 2023 – present; project monitoring exposure"
].join("\n");
assert.equal(extractExperienceMonths(resume, now), 3);
assert.equal(extractExperienceMonths("Education\n2025 - 2029\nInterests\n2023 - 2026", now), 0);
assert.equal(extractExperienceMonths("Experience\nDeveloper 2020 - 2023\nEducation\n2029", now), 36);
assert.equal(extractExperienceMonths("Experience\nIntern Dec - Jan 2026", now), 2);
assert.equal(extractExperienceMonths("Summary\n3 years of professional experience", now), 36);
assert.equal(extractProjects(resume).length, 4);
assert.ok(!extractSkills("JavaScript exposure and monitoring").includes("Java"));
assert.ok(!extractSkills("JavaScript exposure and monitoring").includes("Expo"));
assert.ok(!extractSkills("JavaScript exposure and monitoring").includes("Monitoring"));
assert.equal(detectRole(resume, extractSkills(resume)), "AI/ML Student");
console.log("PASS resume extraction regression checks");

const { skillGapAnalysis } = require("../src/lib/matching.ts");
const makeJob = (title, type, level, required, preferred=[]) => ({job:{title,type,experienceLevel:level,requiredSkills:required,preferredSkills:preferred},missingSkills:[...required,...preferred]});
const gapJobs = [makeJob("Frontend Intern","Internship","Entry",["JavaScript","Figma"]),makeJob("Data Science Intern","Internship","Entry",["Python","SQL"],["Statistics"]),makeJob("Data Analyst","Part-time","Entry",["SQL","Excel"]),makeJob("Senior ML Engineer","Full-time","Senior",["PyTorch"])];
const roleGaps=skillGapAnalysis(["Python"],gapJobs,"AI/ML Student");
assert.equal(roleGaps[0].skill,"SQL");assert.equal(roleGaps[0].priority,"Medium");assert.equal(roleGaps[0].sampleSize,2);
assert.ok(!roleGaps.some(g=>["JavaScript","Figma","PyTorch","Python"].includes(g.skill)));
assert.equal(skillGapAnalysis(["Python"],[gapJobs[1]],"AI/ML Student")[0].priority,"Medium");
assert.equal(skillGapAnalysis([], [gapJobs[0]],"AI/ML Student").length,0);
console.log("PASS role-specific skill gap checks");

const { relatedSkillEvidence, canonicalSkill } = require("../src/lib/skill-evidence.ts");
const { computeMatch, recommendationRank, preferenceScore } = require("../src/lib/matching.ts");
const evidenceText = "Experience\nData Intern\nWorked on demand analysis, regression models and model evaluation.\nProjects\nForecasting · Python\nBuilt a prototype.\nInterests\nSQL and Tableau";
const evidence = relatedSkillEvidence(evidenceText,["Python"]);
assert.equal(evidence["machine learning"].source,"Experience");
assert.equal(evidence["data analysis"].weight,0.8);
assert.ok(!evidence.sql && !evidence.tableau);
assert.deepEqual(relatedSkillEvidence("Experience\nNo experience with regression models.",[]),{});
assert.equal(canonicalSkill("sklearn"),canonicalSkill("Scikit-learn"));
const sampleJob={requiredSkills:["Python","Machine Learning","Data Analysis","SQL"],preferredSkills:[],experienceLevel:"Entry"};
const scored=computeMatch(["Python"],sampleJob,0,evidence);
assert.deepEqual(scored.matchedSkills,["Python"]);
assert.deepEqual(scored.missingRequired,["SQL"]);
assert.equal(scored.relatedSkills.length,2);
assert.ok(scored.matchScore>computeMatch(["Python"],sampleJob,0).matchScore);
assert.equal(computeMatch(["sklearn"],{requiredSkills:["Scikit-learn"],preferredSkills:[],experienceLevel:"Entry"},0).matchScore,98);
assert.ok(recommendationRank(40,{title:"Data Science Intern",type:"Internship",experienceLevel:"Entry"},"AI/ML Student")>recommendationRank(60,{title:"Frontend Intern",type:"Internship",experienceLevel:"Entry"},"AI/ML Student"));
assert.equal(preferenceScore(50,{country:"India",city:"Delhi",type:"Internship",workplace:"Remote"},{country:"India",city:"All"}),54);
console.log("PASS related evidence, scoring and recommendation checks");

assert.equal(extractEducation("Zoya Shah\nzoya@example.com | Mumbai, India\nEducation\nB.Des Communication Design - Westview College | 2020 - 2024"),"B.Des Communication Design - Westview College | 2020 - 2024");
assert.equal(extractEducation("Zoya Shah\nzoya@example.com | Mumbai, India"),null);
assert.equal(detectRole("Meera Kapoor\nData Analyst\nSummary\nData analyst experienced in SQL, Excel and Python.",["SQL","Excel","Python","Pandas","Statistics","Power BI"]),"Data Analyst");
assert.equal(detectRole("Zoya Shah\nProduct Designer\nSummary\nUX research",["Figma"]),"UI/UX Designer");
const scopedJobs = [
  makeJob("UI/UX Designer","Full-time","Mid",["Figma","UX Research","Prototyping","REST API","CI/CD"]),
  makeJob("Product Designer","Full-time","Mid",["Figma","Design Systems"]),
  makeJob("Frontend Developer","Full-time","Mid",["Figma","React","Next.js","CI/CD"])
];
const designGaps=skillGapAnalysis(["Figma"],scopedJobs,"UI/UX Designer");
assert.ok(designGaps.some(g=>g.skill==="UX Research"));
assert.ok(!designGaps.some(g=>["REST API","CI/CD","React","Next.js"].includes(g.skill)));
assert.ok(designGaps.every(g=>g.priority!=="High"));
const three=Array.from({length:3},(_,i)=>makeJob("Data Analyst "+i,"Full-time","Mid",["SQL"]));
assert.equal(skillGapAnalysis([],three,"Data Analyst")[0].priority,"High");
console.log("PASS title, education and role-scoped gap checks");

const { answerReportQuestion, CHAT_PROMPTS } = require("../src/lib/report-assistant.ts");
const chatReport={role:"Data Analyst",score:72,skills:["SQL"],experience:"6 months",projectCount:2,jobs:[{title:"Data Analyst",company:"Example",score:85}],gaps:[{skill:"Tableau",priority:"Medium"}],suggestions:[{title:"Cohort Analysis",desc:"Analyze retention."}]};
assert.match(answerReportQuestion(CHAT_PROMPTS[0],chatReport),/72\/100/);
assert.match(answerReportQuestion(CHAT_PROMPTS[1],chatReport),/Tableau/);
assert.match(answerReportQuestion(CHAT_PROMPTS[2],chatReport),/Data Analyst at Example/);
assert.match(answerReportQuestion(CHAT_PROMPTS[3],chatReport),/Cohort Analysis/);
assert.match(answerReportQuestion("something unrelated",chatReport),/can help/);
console.log("PASS report assistant checks");
