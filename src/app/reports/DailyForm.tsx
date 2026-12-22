"use client";
import React,{useActionState,useState} from "react";
import {saveDaily} from "./save";
import type {Daily} from "@/lib/daily";

export default function DailyForm({branch,date,own}:{branch:string;date:string;own?:Daily}){
  const [message,action,pending]=useActionState(saveDaily,"");
  const [leads,setLeads]=useState(String(own?.leads??""));
  const [calls,setCalls]=useState(String(own?.calls??""));
  const [dirty,setDirty]=useState(false);
  return <details className="dailyEditor">
    <summary>My daily totals · {date}</summary>
    <form action={action} onChange={()=>setDirty(true)} onSubmit={()=>setDirty(false)}>
      <input type="hidden" name="branch" value={branch}/>
      <input type="hidden" name="day" value={date}/>
      <label>Leads Ads<input type="number" inputMode="numeric" min="0" max="9999999" required name="leads"
        value={leads} onChange={e=>setLeads(e.target.value)} readOnly={pending}/></label>
      <label>Calls<input type="number" inputMode="numeric" min="0" max="9999999" required name="calls"
        value={calls} onChange={e=>setCalls(e.target.value)} readOnly={pending}/></label>
      <button disabled={pending}>{pending?"Saving…":"Save my totals"}</button>
      <p role="status">{!dirty&&!pending&&message || "Enter full totals. Saving replaces your figures for this date."}</p>
    </form>
  </details>;
}
