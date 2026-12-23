"use client";
import {useState} from "react";
import {normalize,scan,type Counts} from "@/lib/assignments";

export default function DailyForm({owner,calls,day,staff,importer,save,demo}:{
 owner:string;calls?:number|null;day:string;staff:Record<string,string>|null;importer:string;
 save:(input:{calls:number}|{counts:Counts})=>Promise<string>;demo:boolean
}){
 const [tab,choose]=useState(false),[error,show]=useState(""),[busy,setBusy]=useState(false);
 const [batch,setBatch]=useState<ReturnType<typeof scan>>();
 const [loading,read]=useState(false);
 const email=(name:string,i:number)=>staff?.[normalize(name)]??(demo?"agent"+(i+1)+"@example.test":"");
 async function submit(input:Parameters<typeof save>[0]){
   setBusy(true);show("");
   try{const error=await save(input);show(error);if(!error){choose(false);setBatch(undefined)}}
   catch{show("Save failed. Refresh and check your totals.")}
   finally{setBusy(false)}
 }
 return <section className="dailyEditor">
   <nav>{["My calls","Import CSV"].map((text,i)=><button key={i} disabled={busy||loading} aria-pressed={tab===!!i}
     onClick={()=>{choose(!!i);show("")}}>{text}</button>)}</nav>
   {!tab?calls!=null?<strong>Locked · {calls} calls · {owner} · {day}</strong>:
    <form onSubmit={e=>{e.preventDefault();void submit({calls:Number(new FormData(e.currentTarget).get("calls"))})}}>
     <label>My calls · {owner}<input type="number" inputMode="numeric" min="0" max="9999999" required name="calls"/></label>
     <button disabled={busy}>Save & lock calls</button>
     <p>One entry for {day}. Check your count before saving. A new entry opens at midnight Malaysia time.</p>
    </form>:
    importer?<strong>CSV locked · Imported by {importer} · {day}</strong>:!staff?<p>Only authorised importers can upload assignments.</p>:
    <div>
     <p>Choose the complete export for {day}. Each nonblank row in column F (Assigned To) counts once, including reassignments. File dates are ignored.</p>
     <input type="file" aria-label="Assignment CSV" accept=".csv,text/csv" disabled={busy||loading} onChange={async e=>{
       const file=e.target.files?.[0];setBatch(undefined);show("");
       if(!file)return;
       read(true);
       try{
         if(file.size>5000000)throw Error("Choose a CSV under 5 MB.");
         setBatch(scan(await file.text()));
       }catch(err){show((err as Error).message)}finally{read(false)}
     }}/>
     {batch&&<>
       <h3>{batch.counts.reduce((n,r)=>n+r.leads,0)} assignments · {batch.counts.length} recipients · {batch.skipped} blank</h3>
       {batch.counts.map(({name,leads},i)=><div className="leadRow" key={name}><span>{name}<small>{email(name,i)||"Unmapped · check deployment settings"}</small></span><b>{leads} leads</b></div>)}
       <button disabled={busy||batch.counts.some((r,i)=>!email(r.name,i))} onClick={()=>submit({counts:batch.counts})}>Import & lock for {day}</button>
     </>}
    </div>}
   <p role="status">{busy?"Saving…":error}</p>
 </section>
}
