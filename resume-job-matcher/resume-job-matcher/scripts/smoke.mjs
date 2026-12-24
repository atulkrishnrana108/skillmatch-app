import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const dir=await mkdtemp(path.join(os.tmpdir(),"resume-smoke-"));
const base="http://127.0.0.1:3100";
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3100"],{env:{...process.env,USE_LOCAL_DB:"1",LOCAL_DB_DIR:dir,JOB_FEED_MODE:"sample"},stdio:["ignore","pipe","pipe"]});
let logs="", failures=0;
server.stdout.on("data",b=>logs+=b);server.stderr.on("data",b=>logs+=b);
async function req(url,body){let r=await fetch(base+url,body===undefined?{}:{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});let t=await r.text();if(!r.ok)throw Error(r.status+" "+t.slice(0,200));return JSON.parse(t)}
async function check(name,fn){try{let v=await fn();console.log("PASS",name);return v}catch(e){failures++;console.error("FAIL",name,String(e));return null}}
try{
let ready=false;for(let i=0;i<120;i++){if(server.exitCode!==null)break;try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}if(!ready)throw Error("Server did not start");
await check("health",()=>req("/api/health"));
await check("resume import",async()=>{const form=new FormData();form.append("file",new Blob(["Alex Morgan\\nSkills\\nPython, React"],{type:"text/plain"}),"resume.txt");const r=await fetch(base+"/api/resume-import",{method:"POST",body:form});assert.equal(r.status,200);assert.ok((await r.json()).text.includes("Alex Morgan"));});
let jobs=await check("jobs",async()=>{let r=await req("/api/jobs");assert.ok(r.jobs.length);return r.jobs});
let a=await check("analyze",async()=>{let r=await req("/api/analyze",{targetRole:"Frontend Developer",targetType:"Internship",text:"Software engineer with 5 years of experience in React, TypeScript, Node.js, Python and PostgreSQL. Bachelor degree in Computer Science. Built a web application project."});assert.ok(r.analysis.id);assert.ok(r.matches.length);assert.ok(r.matches.every(m=>m.job.type==="Internship"));return r.analysis});
if(a&&jobs){await check("save",()=>req("/api/saved",{jobId:jobs[0].id}));await check("saved list",async()=>assert.ok((await req("/api/saved")).jobs.some(j=>j.id===jobs[0].id)));await check("history",async()=>assert.ok((await req("/api/analyses")).analyses.some(x=>x.id===a.id)));await check("details",()=>req("/api/analyses/"+a.id));await check("jd match",()=>req("/api/jd-match",{analysisId:a.id,jdText:"We need a software engineer with React, TypeScript, Node.js and PostgreSQL experience to build web applications with our product team."}));await check("insights",()=>req("/api/insights",{analysisId:a.id,jobId:jobs[0].id}));
await check("report reviews",async()=>{const url="/api/analyses/"+a.id+"/reviews";assert.equal((await req(url)).reviews.length,0);const saved=await req(url,{rating:4,reviewer:"Demo reviewer",feedback:"Helpful report."});assert.equal(saved.review.rating,4);assert.equal((await req(url)).reviews[0].feedback,"Helpful report.");});
await check("review validation",async()=>{const r=await fetch(base+"/api/analyses/"+a.id+"/reviews",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({rating:6,feedback:"Test"})});assert.equal(r.status,400);});
for(let p of ["/","/analyze","/resume-builder","/career","/jobs","/history","/saved","/jd-match","/results/"+a.id])await check("page "+p,async()=>assert.equal((await fetch(base+p)).status,200))}
}catch(e){failures++;console.error(String(e))}finally{server.kill();if(failures)console.error(logs.slice(-4000));process.exitCode=failures?1:0}
