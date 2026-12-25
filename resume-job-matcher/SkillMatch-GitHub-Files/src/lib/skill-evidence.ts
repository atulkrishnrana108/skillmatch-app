import { resumeSections } from "./resume-extraction";

export type SkillEvidence = { skill: string; source: "Experience" | "Project"; phrase: string; weight: number };
export type SkillEvidenceMap = Record<string, SkillEvidence>;

// These phrases indicate related exposure. They do not establish proficiency.
const relatedPhrases: { skill: string; pattern: RegExp; weight: number }[] = [
  { skill: "Machine Learning", pattern: /\b(?:regression models?|model evaluation|predictive model(?:ling|ing|s)?|trained (?:a |the )?models?)\b/i, weight: 0.65 },
  { skill: "Data Analysis", pattern: /\b(?:demand analysis|sales forecasting|data preprocessing|analy[sz]ed (?:the )?data|data exploration)\b/i, weight: 0.8 },
  { skill: "Statistics", pattern: /\b(?:regression models?|statistical analysis|hypothesis testing)\b/i, weight: 0.6 },
];

const aliases: Record<string, string> = {
  "ml": "machine learning", "machine-learning": "machine learning",
  "sklearn": "scikit-learn", "scikit learn": "scikit-learn",
  "data analytics": "data analysis", "postgres": "postgresql",
  "nodejs": "node.js", "typescript": "typescript", "javascript": "javascript",
};
export function canonicalSkill(skill: string): string {
  const key = skill.trim().toLowerCase().replace(/\s+/g, " ");
  return aliases[key] || key;
}

export function relatedSkillEvidence(text: string, explicitSkills: string[]): SkillEvidenceMap {
  const known = new Set(explicitSkills.map(canonicalSkill));
  const sections = resumeSections(text);
  const result: SkillEvidenceMap = {};
  for (const rule of relatedPhrases) {
    const key = canonicalSkill(rule.skill);
    if (known.has(key)) continue;
    for (const [source, lines] of [["Experience", sections.experience], ["Project", sections.projects]] as const) {
      const match = lines.filter(line => !/\b(?:no|without|lack(?:ing)?|never|learning about|plan to learn)\b/i.test(line)).join("\n").match(rule.pattern);
      if (match) { result[key] = { skill: rule.skill, source, phrase: match[0], weight: rule.weight }; break; }
    }
  }
  return result;
}
