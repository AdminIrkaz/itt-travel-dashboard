"use client";
import {reportEmail} from "@/lib/report-email";
import {useState,useRef} from "react";
import {emailManager} from "./email";
import type {ManagerReport} from "@/lib/manager-pdf";
export default function ManagerEmail({demo,report,date,end,filter}:{demo:boolean;report:ManagerReport;date:string;end:string;filter:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,set]=useState(false),[busy,wait]=useState(false),[message,show]=useState("");
  return <div>
    <button disabled={(!report.lines.length&&report.stats[0][1]==="—")||busy} onClick={()=>{set(true);dialog.current?.showModal()}}>{demo?"Preview manager email":"Email manager"}</button>
    <dialog ref={dialog} aria-label="Manager email" onClose={()=>{set(false);show("")}}>
    {open&&<section className="emailPanel">

       <iframe title="Manager email preview" sandbox="" style={{width:"100%",height:"68dvh",border:0}} srcDoc={reportEmail(report,window.location.origin).html}/>
      {demo?<p>Preview only · No email sent.</p>:<button disabled={busy||message.startsWith("Accepted")} onClick={async()=>{
        wait(true);
        try{show(await emailManager(date,end,filter,JSON.stringify(report)))}
        catch{show("Delivery unconfirmed. Check before retrying.")}
        finally{wait(false)}
      }}>Send to manager</button>}
      <button disabled={busy} onClick={()=>dialog.current?.close()}>Close</button>
      {message&&<p role="status">{message}</p>}
    </section>}
    </dialog>
  </div>
}
