const fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const names=["resume-extraction","skill-evidence","skills","matching","seed-data","report-pdf","report-assistant","job-preferences","career-workspace","resume-builder"];
let bundle="const modules=Object.create(null),cache=Object.create(null);\n";
for(const name of names){
 const source=fs.readFileSync(path.join("src","lib",name+".ts"),"utf8");
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 bundle+="modules["+JSON.stringify("./"+name)+"]=function(module,exports,require){\n"+js+"\n};\n";
}
bundle+='function require(name){if(cache[name])return cache[name].exports;if(!modules[name])throw Error("Unknown module "+name);const m={exports:{}};cache[name]=m;modules[name](m,m.exports,require);return m.exports;}\n';
bundle+=fs.readFileSync("review/launch-entry.js","utf8")+"\n"+fs.readFileSync("review/launch.js","utf8");
const html=fs.readFileSync("review/launch.html","utf8").replace("<!-- BUNDLE -->","<script>"+bundle.replace(/<\/script/gi,"<\\/script")+"</script>");
fs.mkdirSync("demo-launch",{recursive:true});fs.writeFileSync("demo-launch/index.html",html);
console.log("Built demo-launch/index.html");
