export type AssistantReport = {
  role: string; score: number; skills: string[]; experience: string; projectCount: number;
  jobs: { title: string; company: string; score: number }[];
  gaps: { skill: string; priority: string; sampleSize?: number }[];
  suggestions: { title: string; desc: string }[];
};

export const CHAT_PROMPTS = ["Why is my score this low?", "Which skills should I learn?", "Which job should I try?", "What project should I build?"];

export function answerReportQuestion(question: string, report: AssistantReport): string {
  const q = question.toLowerCase();
  if (/\b(skill|skills|gap|learn|seekh|missing|sql|roadmap)\b/.test(q)) {
    if (!report.gaps.length) return "No missing skills were found in the selected roles. Check individual job requirements for your target role.";
    return "The report suggests checking " + report.gaps.slice(0, 4).map(g => g.skill + " (" + g.priority + ")").join(", ") + ". These are suggestions based on the listings in this report. Confirm what your target job actually requires.";
  }
  if (/\b(job|jobs|role|apply|match|best|naukri)\b/.test(q)) {
    if (!report.jobs.length) return "There are no matching jobs in this report yet.";
    const first = report.jobs[0];
    const highest = report.jobs.reduce((a,b) => b.score > a.score ? b : a, first);
    return "The top recommendation is " + first.title + " at " + first.company + " (" + first.score + "%). The highest displayed match score is " + highest.score + "% for " + highest.title + ". Ranking may also consider role relevance and experience.";
  }
  if (/\b(project|projects|portfolio|build|banao)\b/.test(q)) {
    const p = report.suggestions[0];
    return p ? "A suggested project is " + p.title + ". " + p.desc : "No project suggestion is available for this report.";
  }
  if (/\b(score|scores|ats|estimate|low|high|kyun|why|experience|months)\b/.test(q)) {
    return "Your resume estimate is " + report.score + "/100. The app uses detected skills, experience, education, projects and text length. It found " + report.skills.length + " skills and " + report.projectCount + " projects, with " + report.experience + " experience. This is a rule-based estimate, not an employer's ATS result.";
  }
  if (/\b(hello|hi|hey|namaste|bhalo|help)\b/.test(q)) return "I can explain your score, suggested skills, matched jobs or project ideas for this report. Try one of the prompts.";
  return "I can help with this report's score, skills, matched jobs and suggested projects. Try asking about one of those topics.";
}
