import {toCanvas} from "html-to-image";
import {zipSync} from "fflate";
import {printDensity} from "./print-pages";

// Render the same card at a consistent desktop width even on mobile.
export async function exportCard(source:HTMLElement,filename:string,receive:(blob:Blob,name:string)=>void){
  const host=document.createElement("div");
  host.className="crm salesReport cardExport";
  host.setAttribute("aria-hidden","true");
  const card=source.cloneNode(true) as HTMLElement;
  const groups=Array.from(card.querySelectorAll<HTMLElement>(".staffSales"));
  groups.forEach(g=>g.remove());
  host.append(card);
  const wrapper=document.createElement("div");
  wrapper.style.cssText="position:fixed;left:-10000px;top:0;pointer-events:none";
  wrapper.append(host);
  document.body.append(wrapper);
  try{
    await document.fonts.ready;
    await Promise.all(Array.from(card.querySelectorAll("img"),img=>img.decode()));
    const files:Record<string,Uint8Array>={};
    async function capture(){
      const canvas=await toCanvas(host,{pixelRatio:1,canvasWidth:2480,canvasHeight:3508,skipFonts:true});
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG failed"))));
      canvas.width=canvas.height=0;
      files[filename+"-"+String(Object.keys(files).length+1).padStart(2,"0")+".png"]=printDensity(new Uint8Array(await blob.arrayBuffer()));
    }
    for(const group of groups){
      const rows=Array.from(group.querySelectorAll(".tripLine"));
      rows.forEach(row=>row.remove());
      card.append(group);
      for(const row of rows){
        group.append(row);
        if(card.offsetHeight<=1150)continue;
        row.remove();
        const continued=!!group.querySelector(".tripLine");
        if(!continued)group.remove();
        await capture();
        card.querySelectorAll(".staffSales").forEach(el=>el.remove());
        group.querySelectorAll(".tripLine").forEach(el=>el.remove());
        if(continued)group.querySelector("header b")!.textContent="Continued";
        card.append(group);
        group.append(row);
      }
    }
    await capture();
    if(Object.keys(files).length===1)receive(new Blob([new Uint8Array(Object.values(files)[0])],{type:"image/png"}),filename+".png");
    else receive(new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:"application/zip"}),filename+".zip");
  }finally{wrapper.remove()}
}
