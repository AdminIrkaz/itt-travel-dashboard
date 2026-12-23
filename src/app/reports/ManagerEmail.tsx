"use client";
import {useState,useEffect} from "react";
import {emailManager} from "./email";
import type {ManagerReport} from "@/lib/manager-pdf";
export default function ManagerEmail({demo,report,date,end,filter}:{demo:boolean;report:ManagerReport;date:string;end:string;filter:string}){
  const [url,set]=useState(""),[busy,wait]=useState(false),[message,show]=useState("");
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
  async function prepare(){
    wait(true);
    try{
      const {managerPdf}=await import("@/lib/manager-pdf");
      set(URL.createObjectURL(new Blob([new Uint8Array(await managerPdf(report))],{type:"application/pdf"})));
    }catch{show("Could not prepare the PDF.")}
    finally{wait(false)}
  }
  return <div>
    <button disabled={(!report.lines.length&&report.stats[0][1]==="—")||busy} onClick={prepare}>{demo?"Preview manager PDF":"Email manager"}</button>
    {url&&<section className="emailPanel">
      <strong>Irkaz Leads Report · {report.period}</strong>
      <a href={url} target="_blank" rel="noreferrer">Preview PDF attachment</a>
      {demo?<p>Preview only · No email sent.</p>:<button disabled={busy||message.startsWith("Accepted")} onClick={async()=>{
        wait(true);
        try{show(await emailManager(date,end,filter))}
        catch{show("Delivery unconfirmed. Check before retrying.")}
        finally{wait(false)}
      }}>Send to manager</button>}
      <button disabled={busy} onClick={()=>{set("");show("")}}>Close</button>
    </section>}
    {message&&<p role="status">{message}</p>}
  </div>
}
