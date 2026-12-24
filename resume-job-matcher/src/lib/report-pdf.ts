type Report = {
  name: string | null; role: string; experience: string; education: string | null;
  projectCount: number; score: number; skills: string[]; strong: number; average: number;
  jobs: { title: string; company: string; location: string; score: number; relatedSkills?: {skill: string; source: string; phrase: string}[] }[];
  rankReason?: string; highestScore?: number;
  gaps: { skill: string; category: string; priority: string; sampleSize?: number; requiredDemand?: number }[];
  suggestions: { title: string; desc: string }[];
};
export function candidateName(text: string): string | null {
  for (const line of text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,8)) {
    const s=line.replace(/^(?:full name|name)\s*:\s*/i,"").split(/\s*[|·]\s*|\s+[—–]\s+/)[0].trim();
    if(s.length>60 || /student|developer|engineer|resume|curriculum|profile|summary|education|experience|skills|university|analyst|@|https|www\./i.test(s)) continue;
    if(/^[\p{L}][\p{L}'’. -]*$/u.test(s) && s.split(/\s+/).length>=2 && s.split(/\s+/).length<=5) return s;
  }
  return null;
}
function pdfBlob(pages: Uint8Array[]): Blob {
  const enc=new TextEncoder(), parts:Uint8Array[]=[], offsets:number[]=[]; let n=0;
  function add(v:string|Uint8Array){const b=typeof v==="string"?enc.encode(v):v;parts.push(b);n+=b.length;}
  function obj(id:number,s:string){offsets[id]=n;add(id+" 0 obj\n"+s+"\nendobj\n");}
  add("%PDF-1.4\n");obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
  obj(2,"<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>");
  pages.forEach((jpg,i)=>{
    const id=3+i*3;
    obj(id,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 "+(id+1)+" 0 R >> >> /Contents "+(id+2)+" 0 R >>");
    offsets[id+1]=n;add((id+1)+" 0 obj\n<< /Type /XObject /Subtype /Image /Width 1400 /Height 990 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpg.length+" >>\nstream\n");add(jpg);add("\nendstream\nendobj\n");
    const s="q 842 0 0 595 0 0 cm /Im0 Do Q";
    obj(id+2,"<< /Length "+enc.encode(s).length+" >>\nstream\n"+s+"\nendstream");
  });
  const start=n,count=3+pages.length*3;add("xref\n0 "+count+"\n0000000000 65535 f \n");
  for(let i=1;i<count;i++)add(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  add("trailer\n<< /Size "+count+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF");
  const bytes=new Uint8Array(n);let pos=0;for(const p of parts){bytes.set(p,pos);pos+=p.length;}
  return new Blob([bytes.buffer],{type:"application/pdf"});
}
export function downloadStyledReport(r: Report) {
  const pages:Uint8Array[]=[], canvas=document.createElement("canvas");canvas.width=1400;canvas.height=990;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");const c=ctx;let y=0;
  function box(x:number,t:number,w:number,h:number,color:string|CanvasGradient){c.fillStyle=color;c.beginPath();c.roundRect(x,t,w,h,18);c.fill();}
  function txt(s:string,x:number,t:number,size:number,color="#172554",bold=false){c.font=(bold?"700 ":"400 ")+size+"px Arial";c.fillStyle=color;c.fillText(s,x,t);}
  function page(){c.fillStyle="#f1f5f9";c.fillRect(0,0,1400,990);y=48;txt("SkillMatch / Resume Report",48,y+20,22,"#4338ca",true);y+=48;}
  function save(){pages.push(Uint8Array.from(atob(canvas.toDataURL("image/jpeg",.94).split(",")[1]),ch=>ch.charCodeAt(0)));}
  function room(h:number){if(y+h>940){save();page();}}
  function wrap(s:string,width:number,size:number):string[]{c.font=size+"px Arial";const a:string[]=[];let l="";for(const w of s.split(/\s+/)){const t=l?l+" "+w:w;if(l&&c.measureText(t).width>width){a.push(l);l=w;}else l=t;}if(l)a.push(l);return a;}
  function heading(s:string){room(50);txt(s,48,y+28,26,"#172554",true);y+=50;}
  page();const gradient=c.createLinearGradient(48,0,1352,260);gradient.addColorStop(0,"#080f24");gradient.addColorStop(1,"#32126b");
  box(48,y,1304,220,gradient);txt("YOUR REPORT",78,y+36,16,"#c7d2fe",true);
  txt(wrap(r.name||"Resume Report",850,40)[0]||"Resume Report",78,y+88,40,"#ffffff",true);
  txt(r.role+" | "+r.experience+" experience",78,y+130,23,"#e0e7ff");
  txt(r.skills.length+" skills detected | "+r.projectCount+" projects",78,y+170,21,"#c7d2fe");
  box(1030,y+28,150,160,"#ffffff");txt(r.score+"/100",1048,y+91,28,"#4338ca",true);txt("Estimate",1050,y+127,17,"#475569");
  box(1195,y+28,135,75,"#ffffff22");txt(String(r.strong),1210,y+60,25,"#ffffff",true);txt("Strong",1210,y+85,16,"#e0e7ff");
  box(1195,y+115,135,75,"#ffffff22");txt(r.average+"%",1210,y+148,25,"#ffffff",true);txt("Avg. match",1210,y+173,15,"#e0e7ff");y+=242;
  const cards=[["Experience",r.experience],["Education",r.education||"Not detected"],["Projects",r.projectCount+" found"],["Top recommendation",r.jobs[0]?r.jobs[0].title+" · "+r.jobs[0].score+"%":"None"]];
  cards.forEach(([label,value],i)=>{const x=48+i*328;box(x,y,312,108,"#ffffff");txt(label.toUpperCase(),x+18,y+28,15,"#64748b",true);wrap(value,276,18).slice(0,2).forEach((l,j)=>txt(l,x+18,y+56+j*23,18,"#172554",true));});y+=130;
  if(r.rankReason){for(const line of wrap(r.rankReason+" Highest displayed match score: "+(r.highestScore??0)+"%.",1250,18)){room(28);txt(line,60,y+20,18,"#475569");y+=28;}}
  heading("Skills detected");let x=48;
  for(const skill of r.skills){c.font="700 17px Arial";const w=Math.min(1250,c.measureText(skill).width+28);if(x+w>1352){x=48;y+=40;}if(y+36>940){save();page();x=48;}box(x,y,w,32,"#e0e7ff");txt(skill,x+14,y+22,17,"#3730a3",true);x+=w+8;}
  y+=52;heading("Matched jobs");
  for(const j of r.jobs){const lines=wrap(j.title+" - "+j.company,1050,22),related=j.relatedSkills?.length?wrap("Related evidence (confirm depth): "+j.relatedSkills.map(s=>s.skill+" - "+s.phrase+" ("+s.source+")").join("; "),1200,17):[],h=55+lines.length*25+related.length*22;room(h+12);box(48,y,1304,h,"#ffffff");lines.forEach((l,i)=>txt(l,68,y+29+i*25,22,"#172554",true));txt(j.location,68,y+47+lines.length*25,17,"#64748b");related.forEach((l,i)=>txt(l,68,y+69+lines.length*25+i*22,17,"#4338ca"));txt(j.score+"%",1250,y+42,25,"#4338ca",true);y+=h+10;}
  heading("Skill gaps - relevant sample roles"); if(r.gaps.length){room(50);txt("Based on "+r.gaps[0].sampleSize+" relevant sample roles. Small samples provide limited evidence.",60,y+20,17,"#64748b");txt("High priority requires at least 3 roles requiring the skill.",60,y+42,17,"#64748b");y+=50;}for(let i=0;i<r.gaps.length;i+=2){room(40);for(let j=0;j<2 && i+j<r.gaps.length;j++){const g=r.gaps[i+j];txt(g.skill+" | "+g.category+" | "+g.priority,60+j*650,y+24,19,"#334155");}y+=35;}
  y+=16;heading("Suggested projects");for(const p of r.suggestions){const lines=wrap(p.desc,1240,19),h=52+lines.length*24;room(h+12);box(48,y,1304,h,"#ffffff");txt(p.title,68,y+27,21,"#3730a3",true);lines.forEach((l,i)=>txt(l,68,y+52+i*24,19,"#334155"));y+=h+12;}
  save();const url=URL.createObjectURL(pdfBlob(pages)),a=document.createElement("a");a.href=url;a.download=(r.name||"skillmatch").replace(/[^\p{L}\p{N} -]/gu,"").trim().replace(/\s+/g,"-")+"-report.pdf";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
