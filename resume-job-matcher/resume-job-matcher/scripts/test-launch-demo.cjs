const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync("demo-launch/index.html","utf8");
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
class Element {
 constructor(){this.value="";this.children=[];this.dataset={};this.hidden=false;this.style={};}
 append(...a){this.children.push(...a)} replaceChildren(...a){this.children=a}
 addEventListener(){} setAttribute(){} click(){if(this.onclick)this.onclick()}
}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};
for(const id of ["job-type","job-country","job-workplace"])get(id).value="All";
const storage=new Map();
const ctx={document:{getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>[],body:new Element()},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{dispatchEvent(){},print(){}},Event,URL,Blob,console,setTimeout};
vm.runInNewContext(script,ctx);
assert.ok(get("explore-jobs").children.length>4);
assert.ok(get("jobs").children.length>0);
get("job-type").value="Internship";vm.runInNewContext("explore()",ctx);
assert.ok(get("explore-jobs").children.length>0);
vm.runInNewContext('renderTool("tracker");showView("builder")',ctx);
assert.equal(get("builder").hidden,false);
console.log("PASS static demo initialization, sample search, report and builder");
