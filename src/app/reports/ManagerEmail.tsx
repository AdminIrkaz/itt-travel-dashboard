"use client";
import {useState,useEffect} from "react";
import {emailManager} from "./email";
import type {ManagerReport} from "@/lib/manager-pdf";
export default function ManagerEmail({card,demo,report,date,end,filter}:{card:React.RefObject<HTMLElement|null>;demo:boolean;report:ManagerReport;date:string;end:string;filter:string}){
  const [url,set]=useState(""),[busy,wait]=useState(false),[message,show]=useState("");
  const [pages,store]=useState<FormData>();
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
  async function prepare(){
    wait(true);show("");
    try{
      const {managerPdf}=await import("@/lib/manager-pdf");
      const {renderCardPages}=await import("@/lib/card-export");
      if(!card.current)return;
      const images=await renderCardPages(card.current);
      const form=new FormData();
      form.set("report",JSON.stringify(report));
      for(const image of images)form.append("page",new Blob([image],{type:"image/png"}),"page.png");
      store(form);
      set(URL.createObjectURL(new Blob([new Uint8Array(await managerPdf(images))],{type:"application/pdf"})));
    }catch{show("Could not prepare the PDF.")}
    finally{wait(false)}
  }
  return <div>
    <button disabled={(!report.lines.length&&report.stats[0][1]==="—")||busy} onClick={prepare}>{demo?"Preview manager PDF":"Email manager"}</button>
    {url&&pages&&<section className="emailPanel">
      <strong>Irkaz Leads Report · {report.period}</strong>
      <a href={url} target="_blank" rel="noreferrer">Preview PDF attachment</a>
      {demo?<p>Preview only · No email sent.</p>:<button disabled={busy||message.startsWith("Accepted")} onClick={async()=>{
        const files=pages.getAll("page");
        if(files.length>10||files.reduce((sum,file)=>sum+(file instanceof Blob?file.size:0),0)>4000000){
          show("This report is too large to email. Select a shorter period.");return;
        }
        wait(true);
        try{show(await emailManager(date,end,filter,pages))}
        catch{show("Delivery unconfirmed. Check before retrying.")}
        finally{wait(false)}
      }}>Send to manager</button>}
      <button disabled={busy} onClick={()=>{store(undefined);set("");show("")}}>Close</button>
    </section>}
    {message&&<p role="status">{message}</p>}
  </div>
}
