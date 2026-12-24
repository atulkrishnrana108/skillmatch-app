const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync("review-site/index.html","utf8");
const code=html.slice(html.indexOf("<script>")+8,html.lastIndexOf("</script>"));
class Element {
 constructor(){this.value="";this.textContent="";this.children=[];}
 append(...v){this.children.push(...v);}
 replaceChildren(...v){this.children=v;}
  setAttribute(k,v){this[k]=v;}
}
const elements=new Map(),storage=new Map();
const document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement(){return new Element();}};
vm.runInNewContext(code,{document,console,Date,TextEncoder,Uint8Array,Blob,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}});
assert.ok(document.getElementById("name").textContent);
assert.ok(document.getElementById("jobs").children.length>0);
document.getElementById("resume").value="Upmanyu Raj\nComputer Science AI & ML Student\nSummary\nAI agents and Python projects.\nExperience\nData Intern May - July 2026\nProjects\nExample · Python\nSkills\nPython, Pandas, NumPy";
document.getElementById("analyze").onclick();
assert.equal(document.getElementById("name").textContent,"Upmanyu Raj");
assert.equal(document.getElementById("role").textContent,"AI/ML Student");
assert.match(document.getElementById("meta").textContent,/3 months/);
document.getElementById("chat-panel").hidden=true;
document.getElementById("chat-toggle").onclick();
assert.equal(document.getElementById("chat-panel").hidden,false);
document.getElementById("chat-toggle").onclick();
assert.equal(document.getElementById("chat-panel").hidden,true);
document.getElementById("chat-question").value="Which skills should I learn?";
document.getElementById("chat-send").onclick();
assert.ok(document.getElementById("chat-log").children.length>=2);
document.getElementById("review-rating").value="4";
document.getElementById("review-name").value="Demo friend";
document.getElementById("review-feedback").value="Useful report.";
document.getElementById("review-submit").onclick();
assert.match(document.getElementById("review-status").textContent,/saved/);
assert.equal(storage.size,1);
assert.equal(document.getElementById("review-list").children.length,1);
console.log("PASS static demo sample and AI/ML analysis");
