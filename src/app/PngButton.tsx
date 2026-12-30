"use client";
import React,{useState} from "react";
import {exportPages} from "@/lib/a4";

export default function PngButton({build,card}:{card?:React.RefObject<HTMLElement|null>;build:()=>Parameters<typeof exportPages>[0] | null}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  async function download(){
    setError(false);
    setBusy(true);
    try{
      const report=build();
      if(!report)return;
      const receive=(blob:Blob,name:string)=>{
        const link=document.createElement("a");
        link.href=URL.createObjectURL(blob);
        link.download=name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      };
      if(card?.current){
        const {exportCard}=await import("@/lib/card-export");
        await exportCard(card.current,report.filename,receive);
      }else{
        const logo=new Image();
        logo.src="/irkaz-logo.png";
        await logo.decode();
        await exportPages(report,logo,receive);
      }
    }catch{
      setError(true);
    }finally{setBusy(false);}
  }
  return <><button type="button" className="btn" onClick={download} disabled={busy}
    title={card?"A4 PNG · Multiple pages download as a ZIP":"One PDF · Departures grouped by month"}>{busy?"Preparing…":card?"↓ Download PNG":"↓ Download PDF"}</button>
    {error&&<span role="alert">Export failed. Try a smaller selection.</span>}</>;
}
