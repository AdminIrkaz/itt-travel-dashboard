import {zipSync} from "fflate";
import {dashboardLayout,paginate,printDensity,type PrintLine} from "./print-pages";
import {salesMetrics,type Cabin} from "./metrics";
import type {ClientRow} from "./departures";
import type {summary} from "./report";

const green="#00533f", ink="#103d34", muted="#506963", gold="#cb982b", pale="#eff6f2";
const count=(n:number)=>n.toLocaleString("en-GB");
const day=(s:string)=>new Date(s+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
type Report={
  title:string; period:string; filename:string; lines:PrintLine[];
  stats:[string,string][]; caption:string; foot:string;
  departures?:string; goal?:{percent:number|null; achieved:number; target:number};
};

export function dashboardReport(rows:ClientRow[],cabin:Cabin,filters:string):Report {
  const m=salesMetrics(rows,cabin);
  const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kuala_Lumpur"}).format(new Date());
  const sorted=[...rows].sort((a,b)=>a.departure.localeCompare(b.departure)||a.id-b.id);
  const months=new Map<string,ClientRow[]>();
  for(const row of sorted){
    const key=row.departure.slice(0,7);
    if(!months.has(key))months.set(key,[]);
    months.get(key)!.push(row);
  }
  const lines:PrintLine[]=[];
  let number=0;
  for(const [key,trips] of months){
    const month=new Date(key+"-01T00:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
    const subtotal=salesMetrics(trips,cabin);
    lines.push({heading:true,label:month,detail:trips.length+(trips.length===1?" departure":" departures"),
      value:count(subtotal.achieved)+" / "+count(subtotal.target)});
    trips.forEach((r,i)=>{
      const t=salesMetrics([r],cabin);
      lines.push({
        label:day(r.departure)+"   ·   "+r.pkg,
        detail:[r.sector,r.flight,r.status,r.ret?"Return "+day(r.ret):""].filter(Boolean).join("   ·   "),
        value:count(t.achieved)+" / "+count(t.target),
        note:t.percent===null?"—":t.percent+"% achieved",
        position:{overall:++number,monthly:i+1,balance:t.balance}
      });
    });
  }
  return {
    title:"Umrah Sales Dashboard",period:[day(date),cabin==="All"?"All categories":cabin,filters].filter(Boolean).join("   /   "),
    filename:"Irkaz-Dashboard-"+date,goal:m,
    stats:[["Seat target",count(m.target)],["Achieved",count(m.achieved)],
      [m.balance<0?"Above target":"Seats remaining",count(Math.abs(m.balance))],["Below 50%",count(m.watch)]],
    caption:rows.length+" departures   /   Achieved by target",
    foot:"All figures reflect the selected filters and seat category.",
    lines
  };
}

export function leadsReport(entries:ReturnType<typeof summary>["entries"],period:string,leads:string,missing:number,filter:string):Report{
  const trips=new Set(entries.map(e=>e.departureId??"row"+e.id)).size;
  const lines:PrintLine[]=[];
  for(const group of new Set(entries.map(e=>e.email))){
    const items=entries.filter(e=>e.email===group);
    lines.push({group,heading:true,label:items[0].name.includes("@")?"Salesperson":items[0].name,detail:"Umrah Registration",value:count(items.reduce((n,e)=>n+e.pax,0))+" pax"});
    for(const e of items)lines.push({group,label:day(e.departure),
      detail:[e.pkg,e.sector,e.room,e.departureId&&"#"+e.departureId].filter(Boolean).join("   ·   "),value:count(e.pax)+" pax"});
  }
  return {
    title:"Sales Report",departures:trips+(trips===1?" departure":" departures"),period:filter?period+"   /   "+filter:period,filename:"Irkaz-Sales-Report-"+period.replaceAll(" ","-"),
    stats:[["Total Leads Ads",leads||"—"],["Umrah Registration",count(entries.reduce((n,e)=>n+e.pax,0))+" pax"]],
    caption:missing?"Partial total  ·  "+missing+" updates without quantities":"Umrah registrations by salesperson and departure",
    foot:"New passengers credited during the selected period  ·  Malaysia time",lines
  };
}

export async function exportPages(report:Report, logo:HTMLImageElement, receive:(blob:Blob,name:string)=>void){
  const canvas=document.createElement("canvas");
  const top=report.goal?632:474;
  const {height,scale,rowHeight,pages}=report.goal?dashboardLayout(report.lines):
    {height:1754,scale:2,rowHeight:82,pages:paginate(report.lines,top)};
  canvas.width=Math.ceil(1240*scale);
  canvas.height=Math.ceil(height*scale);
  const c=canvas.getContext("2d");
  if(!c)throw new Error("Canvas unavailable");
  c.scale(scale,scale);
  const box=(x:number,y:number,w:number,h:number,color:string,r=16)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const text=(s:string,x:number,y:number,size:number,width:number,color=ink,bold=false,right=false)=>{
    c.font=(bold?"700 ":"400 ")+size+"px Arial, sans-serif";
    c.fillStyle=color;c.textAlign=right?"right":"left";c.fillText(s,x,y,width);
  };
  const files:Record<string,Uint8Array<ArrayBuffer>>={};
  for(const [index,page] of pages.entries()){
    box(0,0,1240,height,"white",0);
    box(72,66,1096,6,gold,0);
    c.drawImage(logo,78,98,104,120);
    text("IRKAZ    /    TRAVEL & TOURS",214,123,18,840,green,true);
    text(report.title,212,177,47,945,green,true);
    text(report.period,214,215,22,936,muted);
    const step=1112/report.stats.length;
    report.stats.forEach(([label,value],i)=>{
      if(!report.goal){
        const y=256+i*80;
        box(72,y,1096,72,i===0?pale:green);
        text(label,112,y+46,28,600,i===0?ink:"white",true);
        text(value,1128,y+49,35,390,i===0?ink:"white",true,true);
        return;
      }
      const x=72+i*step;
      const accent=i===1;
      box(x,264,step-16,136,accent?green:pale);
      text(label,x+24,308,22,step-60,accent?"white":muted);
      text(value,x+24,367,43,step-62,accent?"white":ink,true);
    });
    if(report.goal){
      const {percent,target,achieved}=report.goal;
      const fraction=target?Math.min(1,achieved/target):0;
      for(const [amount,color] of [[1,"#efe7d4"],[fraction,green]] as const){
        c.beginPath();c.arc(154,494,57,-Math.PI/2,Math.PI*(2*amount-.5));c.strokeStyle=color;c.lineWidth=15;c.stroke();
      }
      c.font="700 24px Arial, sans-serif";
      c.textAlign="center";c.fillStyle=green;
      c.fillText(percent===null?"—":percent+"%",154,503,86);
      text("Target progress",258,474,26,510,ink,true);
      text(count(achieved)+" of "+count(target)+" seats",1164,474,23,380,muted,false,true);
      for(let i=0;i<40;i++)box(258+i*22.8,506,16,31,i<Math.round(fraction*40)?gold:"#e6ebe7",5);
    }
    text(report.caption,76,top-24,24,1080,green,true);
    if(!page.length)text("No matching records for this selection.",76,top+55,24,980,muted);
    page.forEach((line,i)=>{
      const y=top+i*rowHeight;
      if(line.position){
        if(line.position.monthly%2===1)box(72,y,1096,80,pale,10);
        text("#"+line.position.overall,92,y+33,20,62,green,true);
        text("M"+line.position.monthly,92,y+62,17,62,muted);
        text(line.label,168,y+33,24,590,ink,true);
        text(line.detail,168,y+62,19,590,muted);
        text("Balance",874,y+33,18,100,muted,false,true);
        text(count(line.position.balance),874,y+62,21,100,ink,true,true);
        text(line.value,1140,y+33,25,240,green,true,true);
        text(line.note??"",1140,y+62,19,240,muted,false,true);
        return;
      }
      if(line.heading)box(72,y,1096,80,green,12);
      else if(i%2===0)box(72,y,1096,80,pale,10);
      const x=line.group&&!line.heading?132:96;
      text(line.label,x,y+33,24,740,line.heading?"white":ink,true);
      text(line.detail,x,y+62,19,740,line.heading?"#e2f3ef":muted);
      text(line.value,1140,y+(line.note?33:49),25,246,line.heading?"white":green,true,true);
      if(line.note)text(line.note,1140,y+62,19,246,muted,false,true);
    });
    box(72,height-102,1096,2,gold,0);
    text(report.foot,72,height-64,18,920,muted);
    if(report.goal)text("# Overall   ·   M Monthly",1168,height-64,18,260,green,true,true);
    else text((index+1)+" / "+pages.length,1168,height-64,20,130,green,true,true);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG failed")),"image/png"));
    if(report.goal){
      canvas.width=0;
      const {PDFDocument,PageSizes}=await import("pdf-lib");
      const pdf=await PDFDocument.create();
      pdf.setTitle(report.title);
      const image=await pdf.embedPng(await blob.arrayBuffer());
      // Keep A4 width for typical reports and stay within the PDF page size limit.
      const ratio=image.height/image.width;
      const width=Math.min(PageSizes.A4[0],14400/ratio);
      const sheet=pdf.addPage([width,width*ratio]);
      sheet.drawImage(image,{x:0,y:0,...sheet.getSize()});
      receive(new Blob([new Uint8Array(await pdf.save())],{type:"application/pdf"}),report.filename+".pdf");
      return;
    }
    files[report.filename+"-"+String(index+1).padStart(2,"0")+".png"]=printDensity(new Uint8Array(await blob.arrayBuffer()));
  }
  canvas.width=0;
  if(pages.length===1)receive(new Blob(Object.values(files),{type:"image/png"}),report.filename+".png");
  else receive(new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:"application/zip"}),report.filename+".zip");
}
