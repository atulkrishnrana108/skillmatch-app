const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { jsPDF } = require("jspdf");
const { PDFParse } = require("pdf-parse");
const cache = {};
function load(name) {
  if (cache[name]) return cache[name].exports;
  const mod = { exports: {} }; cache[name] = mod;
  const code = ts.transpileModule(fs.readFileSync("src/lib/" + name + ".ts","utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function("module","exports","require",code)(mod,mod.exports,n => n.startsWith("./") ? load(n.slice(2)) : require(n));
  return mod.exports;
}
(async () => {
  const b=load("resume-builder"), layout=load("resume-layout"), exp=load("resume-export");
  const d=b.emptyDraft();
  d.name="Aisha Rao"; d.headline="Commerce graduate"; d.email="aisha@example.com";
  d.summary="Commerce graduate interested in accounting and financial reporting.";
  d.skills="Excel, Accounting, Bookkeeping";
  d.education=[{...b.emptyEducation(),school:"City College",course:"B.Com",period:"2022 – 2025",grade:"92%",showGrade:false}];
  d.projects=[{...b.emptyProject(),title:"Budget analysis",details:"Compared monthly expenses in Excel and summarized variances."}];
  d.certificates=[{...b.emptyCertificate(),title:"Excel Fundamentals",issuer:"Example Institute",date:"2025"}];
  assert.ok(!b.draftToText(d).includes("92%"));
  assert.ok(!layout.resumeLayout(d).flatMap(s=>s.blocks).some(x=>x.subtitle.includes("92%")));
  d.education[0].showGrade=true;
  assert.ok(b.draftToText(d).includes("92%"));
  assert.ok(b.readDraft(JSON.parse(JSON.stringify(d))));
  assert.equal(b.readDraft({version:2}),null);
  assert.equal(b.mergeDraft(d,{...b.emptyDraft(),name:"Other"}).name,"Aisha Rao");
  assert.ok(!layout.needsPrintFonts(d));
  assert.ok(layout.needsPrintFonts({...d,name:"आशा राव"}));
  const doc=new jsPDF({unit:"mm",format:"a4",compress:true});
  exp.renderResumePdf(d,doc,fs.readFileSync("public/fonts/NotoSans-Regular.ttf").toString("base64"),fs.readFileSync("public/fonts/NotoSans-Bold.ttf").toString("base64"));
  const bytes=Buffer.from(doc.output("arraybuffer"));
  const parser=new PDFParse({data:bytes});
  try {const result=await parser.getText();assert.ok(result.text.includes("Aisha Rao"));assert.ok(result.text.includes("Budget analysis"));} finally {await parser.destroy();}
  if (process.env.PDF_PREVIEW_PATH) fs.writeFileSync(process.env.PDF_PREVIEW_PATH,bytes);
  console.log("PASS draft editing, grade visibility, import and selectable PDF text");
})().catch(e=>{console.error(e);process.exitCode=1;});
