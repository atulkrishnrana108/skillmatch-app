import type { GuideLanguage } from "./guide-chat";

type Language = Exclude<GuideLanguage, "auto">;
type Answer = [string, string, string];
type Entry = { match: RegExp; answer: Answer };

// Curated answers keep the guide available without an external AI service.
const faq: Entry[] = [
  {
    match: /(?:what (?:is|are)|meaning of|define).{0,18}(?:interview)|interview.{0,12}(?:kya|क्या|meaning)/,
    answer: [
      "A job interview is a conversation where an employer learns about your experience and you learn about the role. Prepare examples of your work and questions about the team.",
      "नौकरी का इंटरव्यू एक बातचीत है जिसमें नियोक्ता आपके अनुभव को समझता है और आप भूमिका के बारे में जान सकते हैं। अपने काम के उदाहरण और टीम के बारे में सवाल तैयार रखें।",
      "Job interview ek conversation hai jahan employer aapke experience ko samajhta hai aur aap role ke baare mein jaante hain. Apne kaam ke examples aur team ke liye sawaal ready rakhein."
    ]
  },
  {
    match: /interview|इंटरव्यू|साक्षात्कार/,
    answer: [
      "Prepare a 30-second introduction, review the role description, and practise explaining one project using the situation, task, action and result. For a mock question, try answering: What was a challenge you solved?",
      "30 सेकंड का परिचय तैयार करें, भूमिका का विवरण पढ़ें और किसी प्रोजेक्ट की चुनौती व परिणाम समझाने का अभ्यास करें। अभ्यास सवाल पूछें कि आपने कौन सी चुनौती हल की?",
      "30-second intro ready karein, job description padhein aur ek project ki challenge, action aur result explain karne ki practice karein. Practice sawaal — aapne kaunsi challenge solve ki?"
    ]
  },
  {
    match: /cover letter|covering letter|कवर लेटर/,
    answer: [
      "A cover letter briefly explains why you want the role and what relevant evidence you bring. Start with the role, mention one relevant project or achievement, and close with your interest in speaking further.",
      "कवर लेटर में भूमिका में रुचि और अपनी संबंधित उपलब्धि संक्षेप में लिखें। भूमिका से शुरू करें, एक प्रोजेक्ट बताएँ और बातचीत की इच्छा के साथ समाप्त करें।",
      "Cover letter mein role ka naam, interest aur ek relevant project ya achievement likhein. End mein interview ke liye apni interest batayein."
    ]
  },
  {
    match: /scam|fraud|fake job|job scam|फर्जी|धोखा|dhokha|paise maang| पैसे/,
    answer: [
      "Be cautious if a recruiter asks for upfront fees, passwords or bank details. Verify the company and vacancy on its official website. Never share one-time passwords, and report suspicious listings to the platform.",
      "अगर भर्ती करने वाला पहले पैसे, पासवर्ड या बैंक की जानकारी माँगे तो सावधान रहें। कंपनी की आधिकारिक वेबसाइट पर पद जाँचें। OTP साझा न करें और संदिग्ध विज्ञापन रिपोर्ट करें।",
      "Recruiter pehle paise, password ya bank details maange to savdhaan rahein. Company ki official site par vacancy verify karein. OTP share na karein aur suspicious listing report karein."
    ]
  },
  {
    match: /(?:what (?:is|are)|meaning of|define|meaning|kya (?:hai|hota|hoti)|क्या (?:है|होता|होती)).{0,28}(?:internship|intern|इंटर्न)|(?:internship|इंटर्नशिप).{0,16}(?:kya|क्या|meaning)/,
    answer: [
      "An internship is a short period of work experience where you learn on the job, often under supervision. Some internships are paid and some are unpaid. Check the role, duration and eligibility before applying.",
      "इंटर्नशिप थोड़े समय का कार्य अनुभव है, जिसमें अक्सर मार्गदर्शन के साथ काम सीखते हैं। कुछ में वेतन मिलता है और कुछ में नहीं। आवेदन से पहले अवधि और पात्रता जाँचें।",
      "Internship short-term work experience hoti hai jahan aap kaam seekhte hain. Kuch paid hoti hain, kuch unpaid. Apply karne se pehle duration aur eligibility check karein."
    ]
  },
  {
    match: /(?:what (?:is|are)|meaning of|define).{0,18}(?:resume|résumé|\bcv\b)|(?:resume|résumé|\bcv\b|रिज़्यूमे|सीवी).{0,14}(?:kya|क्या|meaning)/,
    answer: [
      "A resume is a short summary of your education, skills, experience and projects for a job application. Include contact details and tailor the most relevant information to the role.",
      "रिज़्यूमे नौकरी के आवेदन के लिए आपकी शिक्षा, कौशल, अनुभव और प्रोजेक्ट का संक्षिप्त विवरण है। संपर्क जानकारी और भूमिका से जुड़ी बातें शामिल करें।",
      "Resume job application ke liye aapki education, skills, experience aur projects ka short summary hai. Contact details aur role se related information include karein."
    ]
  },
  {
    match: /(?:what (?:is|does)|meaning of|define).{0,20}remote|remote.{0,16}(?:kya|क्या|meaning)/,
    answer: [
      "Remote work means working away from the employer's office, often from home. Some remote roles still require specific locations or working hours, so check the listing.",
      "रिमोट काम में आप नियोक्ता के कार्यालय से बाहर, अक्सर घर से, काम करते हैं। कुछ भूमिकाओं में जगह या समय की शर्तें होती हैं, इसलिए विवरण जाँचें।",
      "Remote work mein aap office se bahar, aksar ghar se kaam karte hain. Kuch roles mein location ya working hours ki condition hoti hai, listing check karein."
    ]
  },
  {
    match: /(?:what (?:is|does)|meaning of|define|kya (?:hai|hota)|क्या (?:है|होता)).{0,20}(?:ats|एटीएस)|(?:\bats\b|एटीएस).{0,12}(?:kya|क्या|meaning)/,
    answer: [
      "ATS stands for applicant tracking system. Employers use it to manage applications, and some systems parse resume text. Use clear headings and relevant, truthful skills. SkillMatch's score is an estimate.",
      "ATS का अर्थ applicant tracking system है। नियोक्ता इससे आवेदन सँभालते हैं और कुछ सिस्टम रिज़्यूमे का टेक्स्ट पढ़ते हैं। साफ शीर्षक और सही कौशल लिखें। SkillMatch का स्कोर अनुमान है।",
      "ATS ka matlab applicant tracking system hai. Employers isse applications manage karte hain aur kuch systems resume text padhte hain. Clear headings aur asli skills likhein. SkillMatch score ek estimate hai."
    ]
  },
  {
    match: /(?:resume|cv|résumé|रिज़्यूमे|सीवी).{0,28}(?:tips|improve|better|strong|sudhar|sudh[aá]r|achha|accha|बेहतर|सुधार)|(?:tips|improve|better|strong|sudhar).{0,20}(?:resume|cv)/,
    answer: [
      "Use clear headings for skills, education, experience and projects. Tailor relevant details to the role, describe achievements with concrete results when possible, and proofread. Keep claims accurate.",
      "कौशल, शिक्षा, अनुभव और प्रोजेक्ट के स्पष्ट शीर्षक रखें। भूमिका के अनुसार जानकारी चुनें, संभव हो तो परिणाम लिखें और जाँच लें। सभी दावे सही रखें।",
      "Skills, education, experience aur projects ke clear headings rakhein. Role ke hisaab se relevant details aur measurable results likhein. Spelling check karein aur claims sach rakhein."
    ]
  },
  {
    match: /fresher|no experience|without experience|experience nahi|experience nahin|अनुभव नहीं/,
    answer: [
      "As a fresher, highlight coursework, internships, volunteer work and personal projects. Explain what you built, the tools used and the outcome. Apply to entry-level roles whose requirements fit your skills.",
      "फ्रेशर के तौर पर पढ़ाई, इंटर्नशिप, स्वयंसेवा और व्यक्तिगत प्रोजेक्ट दिखाएँ। क्या बनाया, कौन से टूल इस्तेमाल किए और क्या परिणाम मिला, यह लिखें। उपयुक्त शुरुआती भूमिकाओं में आवेदन करें।",
      "Fresher hain to coursework, internships, volunteering aur projects highlight karein. Kya banaya, kaun se tools use kiye aur result kya tha likhein. Suitable entry-level roles mein apply karein."
    ]
  },
  {
    match: /(?:what (?:is|are)|kya (?:hai|hota)|क्या (?:है|होता)|define).{0,22}(?:\bai\b|artificial intelligence|कृत्रिम बुद्धिमत्ता)/,
    answer: [
      "AI stands for artificial intelligence. It refers to systems that perform tasks such as recognising patterns, generating text or making predictions. Their outputs can be wrong, so check important information.",
      "AI का अर्थ कृत्रिम बुद्धिमत्ता है। ऐसे सिस्टम पैटर्न पहचानने, टेक्स्ट बनाने या अनुमान लगाने जैसे काम करते हैं। इनके उत्तर गलत हो सकते हैं, इसलिए ज़रूरी जानकारी जाँचें।",
      "AI ka matlab artificial intelligence hai. Ye systems patterns pehchaanne, text banane ya predictions jaise kaam karte hain. Important answers ko verify karein."
    ]
  },
  {
    match: /(?:what (?:is|are)|kya (?:hai|hota)|क्या (?:है|होता)|define).{0,25}(?:programming|coding|software development|कोडिंग)/,
    answer: [
      "Programming means writing instructions a computer can follow. Start with variables, conditions, loops and functions, then practise by building a small project such as a calculator.",
      "प्रोग्रामिंग कंप्यूटर के लिए निर्देश लिखना है। वेरिएबल, शर्तें, लूप और फ़ंक्शन से शुरू करें, फिर कैलकुलेटर जैसा छोटा प्रोजेक्ट बनाएँ।",
      "Programming mein computer ke liye instructions likhte hain. Variables, conditions, loops aur functions se shuru karein, phir calculator jaisa chhota project banayein."
    ]
  },
  {
    match: /^(?:hi|hello|hey|namaste|नमस्ते|हेलो|bhai)[!?.\s]*$/,
    answer: [
      "Hi! I can help with resumes, internships, job searches, interview preparation and SkillMatch reports. What would you like to know?",
      "नमस्ते! मैं रिज़्यूमे, इंटर्नशिप, नौकरी खोज, इंटरव्यू और SkillMatch रिपोर्ट में मदद कर सकता हूँ। आप क्या जानना चाहते हैं?",
      "Namaste! Resume, internship, job search, interview aur SkillMatch report mein help kar sakta hoon. Kya jaana chahenge?"
    ]
  }
];

export function answerGuideFaq(question: string, language: Language): string | null {
  const entry = faq.find(item => item.match.test(question.toLowerCase().normalize("NFKC")));
  return entry ? entry.answer[({ en: 0, hi: 1, hinglish: 2 } as const)[language]] : null;
}
