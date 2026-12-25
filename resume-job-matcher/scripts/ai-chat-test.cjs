const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
require.extensions[".ts"] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, "utf8"),
  {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, file);
const { readChatInput, responseText, summarizeReport, chatServiceError } = require("../src/lib/ai-chat.ts");
const messages = [{role:"user",content:"resume kaise banta hai"}, {role:"assistant",content:"Open Build resume."},
  {role:"user",content:"aur phir?"}];
assert.deepEqual(readChatInput({messages}).messages, messages);
assert.equal(readChatInput({messages:[{role:"system",content:"hello"}]}), null);
assert.equal(readChatInput({messages:[{role:"user",content:"x".repeat(4001)}]}), null);
assert.equal(readChatInput({messages:messages.slice(0,2)}), null);
const report = {role:"Analyst",score:70,skills:["SQL"],experience:"6 months",projectCount:2,jobs:[],gaps:[{skill:"Excel"}],suggestions:[],rawText:"private"};
const summary = summarizeReport(report);
assert.equal(summary.rawText, undefined);
const context = readChatInput({messages,context:{report:{...summary,rawText:"private"}}}).context;
assert.equal(context.report.rawText, undefined);
assert.deepEqual(context.report.gaps, ["Excel"]);
assert.equal(responseText({output:[{type:"reasoning"},{type:"message",content:[{type:"output_text",text:"Hello"}]}]}), "Hello");
assert.equal(responseText({output:[]}), "");
assert.match(chatServiceError(429, {error:{code:"credit_balance_exhausted"}}).error, /billing/);
assert.match(chatServiceError(404, {error:{code:"model_not_found"}}).error, /model/);
assert.match(chatServiceError(401, null).error, /authorize/);
assert.match(chatServiceError(429, null).error, /rate limit/);
console.log("PASS AI chat messages, report summary and response parsing");

async function testRoute() {
  const Module = require("node:module");
  const path = require("node:path");
  const file = path.resolve(__dirname, "../src/app/api/chat/route.ts");
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS}})
    .outputText.replace('require("@/lib/ai-chat")', `require(${JSON.stringify(path.resolve(__dirname, "../src/lib/ai-chat.ts"))})`);
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = module.paths;
  mod._compile(code, file);
  const route = mod.exports;
  const originalKey = process.env.OPENAI_API_KEY, originalFetch = global.fetch;
  try {
    delete process.env.OPENAI_API_KEY;
    assert.equal((await route.GET().json()).configured, false);
    assert.equal((await route.POST(new Request("http://localhost/api/chat", {method:"POST"}))).status, 503);
    process.env.OPENAI_API_KEY = "test-only";
    global.fetch = async (url, init) => {
      assert.equal(url, "https://api.openai.com/v1/responses");
      const body = JSON.parse(init.body);
      assert.equal(body.input.at(-1).content, "aur phir?");
      assert.equal(body.store, false);
      return Response.json({output:[{type:"message",content:[{type:"output_text",text:"Next step"}]}]});
    };
    const result = await route.POST(new Request("http://localhost/api/chat", {method:"POST",body:JSON.stringify({messages})}));
    assert.equal(result.status, 200);
    assert.equal((await result.json()).text, "Next step");
    console.log("PASS AI chat route with mocked provider");
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = originalKey;
  }
}
testRoute().catch(e => { console.error(e); process.exitCode = 1; });
