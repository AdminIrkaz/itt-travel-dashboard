"use client";
import React,{useState} from "react";
import {exportPages} from "@/lib/a4";

export default function PngButton({build}:{build:()=>Parameters<typeof exportPages>[0] | null}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  async function download(){
    setError(false);
    setBusy(true);
    try{
      const report=build();
      if(!report)return;
      const logo=new Image();
      logo.src="/irkaz-logo.png";
      await logo.decode();
      await exportPages(report,logo,(blob,name)=>{
        const link=document.createElement("a");
        link.href=URL.createObjectURL(blob);
        link.download=name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      });
    }catch{
      setError(true);
    }finally{setBusy(false);}
  }
  return <><button type="button" className="btn" onClick={download} disabled={busy}
    title="A4 PNG · Multiple pages download as a ZIP">{busy?"Preparing…":"↓ Download PNG"}</button>
    {error&&<span role="alert">Export failed. Try a smaller selection.</span>}</>;
}
