const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
function load(file, imports = {}) {
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const mod = { exports: {} };
  new Function("module", "exports", "require", js)(mod, mod.exports, name => {
    if (name in imports) return imports[name];
    throw Error("Unexpected import " + name);
  });
  return mod.exports;
}
const prefs = load("src/lib/job-preferences.ts");
let cached, remoteFetches = 0;
const db = {
  select() { return { from() { return { where() { return { async limit() { return cached ? [cached] : []; } }; } }; } }; },
  insert() { return { values(value) { return { async onConflictDoUpdate() { cached = value; } }; } }; }
};
const feeds = load("src/lib/extra-job-feeds.ts", {
  "@/db": { db }, "@/db/schema": { jobFeedCache: { name: "name" } }, "drizzle-orm": { eq() {} },
  "@/lib/skills": { extractSkills: text => /python/i.test(text) ? ["Python"] : [] }, "@/lib/job-preferences": prefs
});
global.fetch = async (url, opts) => {
  if (url.includes("youth4work")) {
    const body = JSON.parse(opts.body);
    assert.equal(body.type, "internship");
    return new Response(JSON.stringify({ hasMore: false, results: [
      { id: 1, title: "Python Intern", company: "Example", city: "Pune", type: "internship", skills: "Python", posted: "2026-12-20", url: "https://www.cos.youth4work.com/example" }
    ] }));
  }
  if (url.includes("remotive")) {
    remoteFetches++;
    return new Response(JSON.stringify({ jobs: [
      { id: 2, title: "Python Intern", company_name: "Example", job_type: "internship", candidate_required_location: "Worldwide", url: "https://remotive.com/remote-jobs/example", description: "<p>Python</p>" },
      { id: 3, title: "Python Intern", company_name: "Other", job_type: "internship", candidate_required_location: "United States", url: "https://remotive.com/remote-jobs/other", description: "Python" }
    ] }));
  }
  throw Error("Unexpected URL");
};
(async () => {
  const youth = await feeds.youth4work({ role: "Python", type: "Internship", city: "Pune" });
  assert.equal(youth.length, 1); assert.equal(youth[0].country, "India"); assert.equal(youth[0].workplace, "Unspecified");
  const remote = await feeds.remotive({ role: "Python", country: "India" });
  assert.equal(remote.length, 1); assert.equal(remote[0].sourceName, "Remotive"); assert.equal(remote[0].workplace, "Remote");
  await feeds.remotive({ role: "Python", country: "India" }); assert.equal(remoteFetches, 1);
  console.log("PASS feed normalization, location filtering and cache");
})().catch(e => { console.error(e); process.exitCode = 1; });
