import type { AssistantReport } from "./report-assistant";

export type GuideLanguage = "auto" | "en" | "hi" | "hinglish";
type Language = Exclude<GuideLanguage, "auto">;
export type Topic = "upload" | "build" | "jobs" | "internship" | "parttime" | "score" | "skills" | "match" | "projects" | "pdf" | "history" | "reviews" | "help";
type Words = [string, string, string];
type Guide = { title: Words; steps: Words[]; path?: string };

const guides: Record<Topic, Guide> = {
  upload: { title: ["Upload a resume", "रिज़्यूमे अपलोड करें", "Resume upload karein"], path: "/analyze", steps: [
    ["Open Analyze and select Choose a file. Pick your PDF, DOCX or text resume.", "Analyze खोलें और Choose a file दबाकर अपना PDF, DOCX या टेक्स्ट रिज़्यूमे चुनें।", "Analyze khol kar Choose a file dabayein. Apna PDF, DOCX ya text resume chunein."],
    ["Select Continue. Add your preferred role and job type if you want.", "Continue दबाएँ। चाहें तो अपनी पसंद की भूमिका और नौकरी का प्रकार चुनें।", "Continue dabayein. Chahein to desired role aur job type chunein."],
    ["Review your choices, then select Analyze and find matches.", "चुनाव जाँचें, फिर Analyze and find matches दबाएँ।", "Choices check karke Analyze and find matches dabayein."] ] },
  build: { title: ["Make a resume", "रिज़्यूमे बनाएँ", "Resume banayein"], path: "/resume-builder", steps: [
    ["Yes, you can make a resume here. Open Build resume and enter your name and contact details.", "हाँ, आप यहाँ रिज़्यूमे बना सकते हैं। Build resume खोलें और अपना नाम व संपर्क जानकारी भरें।", "Haan, aap yahan resume bana sakte hain. Build resume kholein aur apna naam aur contact details bharein."],
    ["Add education, skills and projects. Leave optional marks blank if you prefer.", "शिक्षा, कौशल और प्रोजेक्ट जोड़ें। चाहें तो अंक खाली छोड़ें।", "Education, skills aur projects add karein. Marks nahi dikhane to optional marks blank chhodein."],
    ["Check the preview and use the print or PDF option to save your resume.", "प्रीव्यू जाँचें और प्रिंट या PDF विकल्प से रिज़्यूमे सेव करें।", "Preview check karein aur print ya PDF option se resume save karein."] ] },
  jobs: { title: ["Find opportunities", "अवसर खोजें", "Jobs dhoondhein"], path: "/jobs", steps: [
    ["Open Explore roles. Search for a role or skill, such as Finance.", "Explore roles खोलें। Finance जैसी भूमिका या कौशल खोजें।", "Explore roles kholein. Finance jaisa role ya skill search karein."],
    ["Choose the location, opportunity type and workplace filters you need.", "अपनी ज़रूरत के अनुसार जगह, अवसर का प्रकार और कार्यस्थल चुनें।", "Location, opportunity type aur workplace ke filters chunein."],
    ["Select Show more details on a listing to read its description and requirements.", "विवरण और ज़रूरतें पढ़ने के लिए Show more details दबाएँ।", "Description aur requirements padhne ke liye Show more details dabayein."] ] },
  internship: { title: ["Find internships", "इंटर्नशिप खोजें", "Internship dhoondhein"], path: "/jobs", steps: [
    ["Open Explore roles and choose Internship in the type filter.", "Explore roles खोलें और प्रकार में Internship चुनें।", "Explore roles khol kar type filter mein Internship chunein."],
    ["Search your field and set a location or remote preference.", "अपना क्षेत्र और जगह या Remote चुनें।", "Apna field aur location ya Remote preference chunein."],
    ["Open Show more details to check requirements before applying.", "आवेदन से पहले Show more details से ज़रूरतें पढ़ें।", "Apply karne se pehle Show more details mein requirements padhein."] ] },
  parttime: { title: ["Find part-time work", "पार्ट-टाइम काम खोजें", "Part-time kaam dhoondhein"], path: "/jobs", steps: [
    ["Open Explore roles and select Part-time in the type filter.", "Explore roles खोलें और प्रकार में Part-time चुनें।", "Explore roles khol kar type mein Part-time chunein."],
    ["Set your field and location. Open Show more details to read the listing.", "अपना क्षेत्र और जगह चुनें। Show more details से विवरण पढ़ें।", "Apna field aur location chunein. Show more details se listing padhein."] ] },
  score: { title: ["Understand scores", "स्कोर समझें", "Score samjhein"], path: "/analyze", steps: [
    ["The resume estimate describes general resume content. Each job match compares your skills with that role.", "रिज़्यूमे का अनुमान उसकी सामान्य सामग्री बताता है। हर नौकरी का मैच उस भूमिका से आपके कौशल की तुलना करता है।", "Resume estimate general content batata hai. Har job match aapke skills ko us role se compare karta hai."],
    ["Open a report and expand the job details to see matched and missing skills.", "रिपोर्ट खोलें और मिले तथा बाकी कौशल देखने के लिए नौकरी का विवरण खोलें।", "Report khol kar job details mein matched aur missing skills dekhein."] ] },
  skills: { title: ["Improve skills", "कौशल सुधारें", "Skills improve karein"], path: "/history", steps: [
    ["Open your latest report from History.", "History से अपनी हाल की रिपोर्ट खोलें।", "History se apni latest report kholein."],
    ["Select Skills to improve. Check the suggested skills against your desired role.", "Skills to improve चुनें। सुझावों को अपनी पसंद की भूमिका से मिलाएँ।", "Skills to improve chunein. Suggestions ko desired role se milayein."] ] },
  match: { title: ["Compare jobs", "नौकरियों की तुलना करें", "Jobs compare karein"], path: "/history", steps: [
    ["Open a report from History and select Matched Jobs.", "History से रिपोर्ट खोलकर Matched Jobs चुनें।", "History se report khol kar Matched Jobs chunein."],
    ["Expand a job to compare required skills with your detected skills.", "ज़रूरी और आपके मिले कौशल की तुलना के लिए नौकरी का विवरण खोलें।", "Required aur detected skills compare karne ke liye job details kholein."] ] },
  projects: { title: ["Project ideas", "प्रोजेक्ट के सुझाव", "Project ideas"], path: "/history", steps: [
    ["Open your report from History and look under More tools for Projects to add.", "History से रिपोर्ट खोलें। More tools में Projects to add देखें।", "History se report kholein. More tools mein Projects to add dekhein."],
    ["Pick an idea related to your desired role and describe only work you actually complete.", "अपनी भूमिका से जुड़ा विचार चुनें और केवल पूरा किया हुआ काम लिखें।", "Apne role se related idea chunein aur jo kaam sach mein complete karein wahi likhein."] ] },
  pdf: { title: ["Download a PDF", "PDF डाउनलोड करें", "PDF download karein"], path: "/history", steps: [
    ["Open your report from History and select Download PDF.", "History से रिपोर्ट खोलें और Download PDF दबाएँ।", "History se report khol kar Download PDF dabayein."],
    ["For a resume PDF, open Build resume and use its print or PDF option.", "रिज़्यूमे PDF के लिए Build resume में प्रिंट या PDF विकल्प चुनें।", "Resume PDF ke liye Build resume mein print ya PDF option chunein."] ] },
  history: { title: ["Find past reports", "पुरानी रिपोर्ट खोजें", "Purani reports dekhein"], path: "/history", steps: [
    ["Open History from More in the navigation.", "मेन्यू में More से History खोलें।", "Menu mein More se History kholein."],
    ["Select a report to open it.", "रिपोर्ट खोलने के लिए उसे चुनें।", "Report kholne ke liye use chunein."] ] },
  reviews: { title: ["Review a report", "रिपोर्ट पर समीक्षा दें", "Report review karein"], path: "/history", steps: [
    ["Open a report from History and look for Reviews in More tools.", "History से रिपोर्ट खोलें और More tools में Reviews देखें।", "History se report kholein aur More tools mein Reviews dekhein."],
    ["Choose a rating, write feedback and submit. A shared link needs a hosted app.", "रेटिंग चुनें, प्रतिक्रिया लिखें और जमा करें। साझा लिंक के लिए ऑनलाइन ऐप चाहिए।", "Rating chunein, feedback likhein aur submit karein. Shared link ke liye app online hona chahiye."] ] },
  help: { title: ["Choose a topic", "विषय चुनें", "Topic chunein"], steps: [
    ["I can guide you through resumes, jobs, internships and reports. Choose a topic below.", "मैं रिज़्यूमे, नौकरियों, इंटर्नशिप और रिपोर्ट में मदद कर सकता हूँ। नीचे विषय चुनें।", "Main resume, jobs, internships aur reports mein help kar sakta hoon. Neeche topic chunein."] ] },
};

const index = { en: 0, hi: 1, hinglish: 2 } as const;
export function detectGuideLanguage(text: string): Language {
  if (/[\u0900-\u097f]/.test(text)) return "hi";
  if (/\b(kaise|kya|kyu|kyun|mera|meri|mujhe|karun|karu|karo|chahiye|dhoond|batao|hai|hain|bhai|aage|bana|banau|banaun|banana|nahi|wala|karein|karna)\b/i.test(text)) return "hinglish";
  return "en";
}
export function detectGuideTopic(text: string): Topic | null {
  const q = text.toLowerCase().normalize("NFKC");
  const resume = /\b(resume|résumé|cv)\b|रिज़्यूमे|रिज्यूमे|रेज़्यूमे|सीवी/.test(q);
  // A request to create a resume can also mention internships, PDF or jobs.
  // Recognize the requested action before matching those supporting words.
  const create = /\b(make|making|create|creating|build|building|write|writing|generate|prepare|builder|bana(?:na|ne|u|un|unga|ungi|ye|iye|o|ta|ti)?|bna(?:na|u|un|o)?|banta|banti|bante)\b|बनाना|बनाने|बनाऊँ|बनाऊं|बना(?:\s|$)|बनाएँ|बनाएं|बनता|बनती|तैयार/.test(q);
  const alreadyMade = /\b(bana|bnya|banaya)\s+(hua|huya|hai|hota|tha)|\bban\s+(gaya|gayi|chuka|chuki)|\bbana\s+liya|बना हुआ|बन गया|बन चुका/.test(q);
  const negativeBuild = /\b(nahi|nahin|mat)\s+(?:mujhe\s+)?(?:bana|banana|banau|banane|build|create|make|write)|\b(?:don't|do not|dont)\s+(?:want to\s+)?(?:build|create|make|write)|(?:नहीं|मत)\s*(?:बना|बनाना|बनाएँ)/.test(q);
  if (resume && create && !alreadyMade && !negativeBuild) return "build";
  if (/intern|इंटर्न|प्रशिक्षण/.test(q)) return "internship";
  if (/part.?time|पार्ट.?टाइम/.test(q)) return "parttime";
  if (/download|डाउनलोड|pdf save|save pdf|print/.test(q)) return "pdf";
  if (/review|feedback|रेटिंग|समीक्षा|share|साझा/.test(q)) return "reviews";
  if (/history|previous|पुरानी|पिछली/.test(q)) return "history";
  if (/score|\bats\b|स्कोर|अंक/.test(q)) return "score";
  if (/project|प्रोजेक्ट/.test(q)) return "projects";
  if (/skill|कौशल|सीख|seekh/.test(q)) return "skills";
  if (/match|compar|तुलना/.test(q)) return "match";
  if (/upload|analy|अपलोड|विश्लेषण/.test(q)) return "upload";
  if (/job|role|career|नौकरी|काम|अवसर/.test(q)) return "jobs";
  if (resume) return null;
  if (/help|hello|hi\b|namaste|मदद|नमस्ते/.test(q)) return "help";
  return null;
}
export function guideTitle(topic: Topic, language: Language) { return guides[topic].title[index[language]]; }
export function guideDetail(topic: Topic, language: Language, report?: AssistantReport | null) {
  const details: Record<Topic, Words> = {
    upload: ["You can also paste plain text if file upload is difficult. Choose the role you actually want before comparing results.", "फ़ाइल में परेशानी हो तो टेक्स्ट चिपका सकते हैं। तुलना से पहले अपनी पसंद की भूमिका चुनें।", "File upload mushkil ho to text paste karein. Results se pehle apna desired role chunein."],
    build: ["Use real education and project details. Optional fields can be left empty. Check the preview before saving.", "अपनी असली शिक्षा और प्रोजेक्ट की जानकारी दें। वैकल्पिक जानकारी खाली छोड़ सकते हैं। सेव करने से पहले प्रीव्यू देखें।", "Apni asli education aur projects likhein. Optional fields khaali chhod sakte hain. Save karne se pehle preview dekhein."],
    jobs: ["Filters narrow the listings. If there are no results, try a broader search or clear one filter at a time.", "फ़िल्टर से सूची छोटी होती है। परिणाम न मिलें तो खोज व्यापक करें या एक-एक फ़िल्टर हटाएँ।", "Filters se listings kam hoti hain. Results na milen to search broad karein ya ek-ek filter hataayein."],
    internship: ["An internship listing can have its own eligibility and dates. Read the description and confirm them on the employer's page.", "इंटर्नशिप की पात्रता और तारीखें अलग हो सकती हैं। विवरण पढ़ें और नियोक्ता की वेबसाइट पर जाँचें।", "Internship ki eligibility aur dates alag ho sakti hain. Description padhein aur employer ki site par confirm karein."],
    parttime: ["Check working hours, location and pay in the listing before applying. Some listings may omit these details.", "आवेदन से पहले घंटे, जगह और वेतन देखें। कुछ सूचियों में ये जानकारी नहीं होती।", "Apply karne se pehle hours, location aur pay check karein. Kuch listings mein ye details nahi hoti."],
    score: ["A resume estimate reflects content signals. A match score compares detected skills and other role requirements. Neither guarantees an interview.", "रिज़्यूमे अनुमान सामग्री पर आधारित है। मैच स्कोर भूमिका की ज़रूरतों से तुलना करता है। दोनों से इंटरव्यू की गारंटी नहीं मिलती।", "Resume estimate content par based hai. Match score role ki requirements se compare karta hai. Dono interview ki guarantee nahi dete."],
    skills: ["A suggested skill is a learning priority from the available listings. Check the actual job description and practise the skill before adding it to your resume.", "सुझाव उपलब्ध नौकरियों से आते हैं। असली विवरण देखें और कौशल सीखने के बाद ही रिज़्यूमे में जोड़ें।", "Suggestions available listings se aate hain. Actual description dekhein aur skill seekhne ke baad hi resume mein add karein."],
    match: ["Look at both matched and missing skills. A higher score can help you compare roles, and you should also check the experience and location requirements.", "मिले और बाकी कौशल देखें। स्कोर से भूमिकाओं की तुलना करें और अनुभव व जगह भी जाँचें।", "Matched aur missing skills dono dekhein. Score se roles compare karein aur experience aur location bhi check karein."],
    projects: ["Choose a small project you can finish and explain. Include the problem, tools used and what you built.", "छोटा प्रोजेक्ट चुनें जिसे पूरा करके समझा सकें। समस्या, इस्तेमाल किए टूल और अपना काम लिखें।", "Chhota project chunein jo complete aur explain kar sakein. Problem, tools aur kya banaya likhein."],
    pdf: ["Check the preview for page breaks and missing text before saving. In the print dialog, choose Save as PDF if needed.", "सेव करने से पहले पेज और टेक्स्ट जाँचें। प्रिंट विंडो में ज़रूरत हो तो Save as PDF चुनें।", "Save karne se pehle pages aur text check karein. Print dialog mein zarurat ho to Save as PDF chunein."],
    history: ["Reports appear in History after analysis is saved. If you cannot find one, check that you are using the same app and database or browser demo.", "सेव की गई रिपोर्ट History में दिखती हैं। न मिले तो वही ऐप और डेटाबेस या ब्राउज़र डेमो जाँचें।", "Saved reports History mein dikhti hain. Na mile to wahi app aur database ya browser demo check karein."],
    reviews: ["A hosted report link may let anyone with the link view the report. Share it only with people you trust.", "ऑनलाइन रिपोर्ट लिंक से लिंक पाने वाला व्यक्ति रिपोर्ट देख सकता है। भरोसेमंद लोगों से ही साझा करें।", "Online report link jiske paas ho wo report dekh sakta hai. Sirf trusted logon se share karein."],
    help: ["Start with Analyze to check a resume, Build resume to create one, or Explore roles to browse without uploading.", "जाँच के लिए Analyze, बनाने के लिए Build resume और बिना अपलोड खोजने के लिए Explore roles चुनें।", "Resume check ke liye Analyze, banane ke liye Build resume aur bina upload jobs ke liye Explore roles chunein."],
  };
  const extra = topic === "skills" && report?.gaps.length ? report.gaps.slice(0, 4).map(g => g.skill).join(", ") : "";
  return details[topic][index[language]] + (extra ? " " + extra : "");
}
export function guideStep(topic: Topic, step: number, language: Language, report?: AssistantReport | null) {
  const guide = guides[topic];
  const bounded = Math.max(0, Math.min(step, guide.steps.length - 1));
  let text = guide.steps[bounded][index[language]];
  if (report && bounded === 0) {
    if (topic === "score") text = language === "hi" ? `रिज़्यूमे का सामान्य अनुमान ${report.score}/100 है। यह नौकरी का मैच स्कोर नहीं है।` : language === "hinglish" ? `Aapka general resume estimate ${report.score}/100 hai. Har job ka match alag calculate hota hai.` : `Your general resume estimate is ${report.score}/100. Each job has its own match score.`;
    if (topic === "skills" && report.gaps.length) {
      const names = report.gaps.slice(0, 4).map(g => g.skill).join(", ");
      text = language === "hi" ? `रिपोर्ट में सुझाए गए कौशल हैं ${names}। अपनी पसंद की भूमिका से इन्हें मिलाएँ।` : language === "hinglish" ? `Report mein suggested skills ${names} hain. Inhe apne desired role se compare karein.` : `Your report suggests checking ${names}. Compare them with your desired role.`;
    }
    if (topic === "match" && report.jobs.length) {
      const job = report.jobs[0];
      text = language === "hi" ? `पहली सुझाई गई भूमिका ${job.title} है, मैच ${job.score}%।` : language === "hinglish" ? `Pehli recommended role ${job.title} hai, match ${job.score}%.` : `Your first recommended role is ${job.title} at ${job.company}, with a ${job.score}% match.`;
    }
    if (topic === "projects" && report.suggestions.length) text = report.suggestions[0].title + " — " + report.suggestions[0].desc;
  }
  return { text, step: bounded, total: guide.steps.length, path: guide.path };
}
