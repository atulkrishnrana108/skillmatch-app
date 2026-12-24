const next = require("next");
const http = require("node:http");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "skillmatch-live-"));
  process.env.USE_LOCAL_DB = "1";
  process.env.LOCAL_DB_DIR = dir;
  delete process.env.JOB_FEED_MODE;
  const app = next({ dev: false, hostname: "127.0.0.1" });
  await app.prepare();
  const server = http.createServer(app.getRequestHandler());
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const base = "http://127.0.0.1:" + server.address().port;
    for (const q of ["finance", "editor", "software"]) {
      const res = await fetch(base + "/api/live-jobs?" + new URLSearchParams({ q, country: "India", type: "Internship" }), { signal: AbortSignal.timeout(45000) });
      const data = await res.json();
      console.log(JSON.stringify({ q, http: res.status, sources: data.sourceStatus, jobs: data.jobs?.length, examples: data.jobs?.slice(0, 3).map(j => j.title) }));
      if (!res.ok) process.exitCode = 1;
    }
  } finally { await new Promise(resolve => server.close(resolve)); await app.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
