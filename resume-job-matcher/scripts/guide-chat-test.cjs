const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
require.extensions[".ts"] = (module, file) => {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText;
  module._compile(code, file);
};
const { detectGuideLanguage, detectGuideTopic, guideStep, guideDetail, guideTitle } = require("../src/lib/guide-chat.ts");
assert.equal(detectGuideLanguage("How do I upload?"), "en");
assert.equal(detectGuideLanguage("resume kaise banau"), "hinglish");
assert.equal(detectGuideLanguage("मुझे नौकरी चाहिए"), "hi");
for (const [question, topic] of [
  ["resume kaise banau", "build"], ["मुझे इंटर्नशिप चाहिए", "internship"],
  ["accha mai resume bana sakta hu kya yaha", "build"],
  ["resume kaise banta hai", "build"],
  ["kya mai yaha resume bana sakti hu", "build"],
  ["resume bna sakta hu kya", "build"], ["resume banane ka tarika", "build"],
  ["Can I create a resume here?", "build"], ["make a PDF resume for internships", "build"],
  ["क्या मैं यहाँ रिज़्यूमे बना सकता हूँ", "build"],
  ["resume bana hua hai upload kaise karu", "upload"],
  ["resume nahi banana upload karna hai", "upload"],
  ["resume", null],
  ["find part time jobs", "parttime"], ["resume upload kaise karun", "upload"],
  ["why is my score low", "score"], ["download report PDF", "pdf"], ["skills missing", "skills"],
  ["something unrelated", null]
]) assert.equal(detectGuideTopic(question), topic, question);
assert.equal(detectGuideLanguage("accha mai resume bana sakta hu kya yaha"), "hinglish");
assert.match(guideStep("build", 0, "hinglish").text, /Haan.*resume bana sakte/);
const report = {role:"Analyst",score:72,skills:["SQL"],experience:"6 months",projectCount:2,
  jobs:[{title:"Analyst",company:"Example",score:85}],gaps:[{skill:"Tableau",priority:"Medium"}],suggestions:[]};
assert.match(guideStep("score", 0, "hinglish", report).text, /72\/100/);
assert.match(guideStep("skills", 0, "en", report).text, /Tableau/);
assert.match(guideStep("match", 0, "en", report).text, /Analyst.*85%/);
assert.equal(guideStep("upload", 99, "hi").step, 2);
assert.equal(guideStep("build", 0, "en").path, "/resume-builder");
assert.ok(guideTitle("jobs", "hi") && guideDetail("skills", "hi", report).includes("Tableau"));
console.log("PASS guide languages, topics, steps and report context");
