import {toCanvas} from "html-to-image";
import {zipSync} from "fflate";
import {printDensity} from "./print-pages";

// Render the same card at a consistent desktop width even on mobile.
export async function renderCardPages(source:HTMLElement){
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
    const pages:Uint8Array<ArrayBuffer>[]=[];
    async function capture(){
      const canvas=await toCanvas(host,{pixelRatio:1,canvasWidth:2480,canvasHeight:3508,skipFonts:true});
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG failed"))));
      canvas.width=canvas.height=0;
      pages.push(new Uint8Array(printDensity(new Uint8Array(await blob.arrayBuffer()))));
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
    return pages;
  }finally{wrapper.remove()}
}

export async function exportCard(source:HTMLElement,filename:string,receive:(blob:Blob,name:string)=>void){
  const pages=await renderCardPages(source);
  if(pages.length===1)return receive(new Blob(pages,{type:"image/png"}),filename+".png");
  const files=Object.fromEntries(pages.map((page,i)=>[filename+"-"+String(i+1).padStart(2,"0")+".png",page]));
  receive(new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:"application/zip"}),filename+".zip");
}
