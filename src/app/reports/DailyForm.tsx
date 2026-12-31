"use client";
import {useState} from "react";
import {normalize,scan,type ImportCounts} from "@/lib/assignments";

export default function DailyForm({unlinked,day,staff,importer,save,demo}:{
 unlinked:boolean;day:string;staff:Record<string,string>|null;importer:string;
 save:(input:{counts:ImportCounts})=>Promise<string>;demo:boolean
}){
 const [error,show]=useState(""),[busy,setBusy]=useState(false);
 const [batch,setBatch]=useState<{counts:ImportCounts;skipped:number}>();
 const [loading,read]=useState(false);
 const email=(name:string,i:number)=>(staff&&Object.hasOwn(staff,normalize(name))?staff[normalize(name)]:null)??(demo?"agent"+(i+1)+"@example.test":"");
 const rows=batch?.counts??[];
 const included=rows.filter(row=>!row.ops);
 const total=included.reduce((sum,row)=>sum+row.leads,0);
 const excluded=rows.reduce((sum,row)=>sum+(row.ops?row.leads:0),0);
 const unresolved=!unlinked&&rows.some((r,i)=>!r.ops&&!email(r.name,i));
 function toggleOps(name:string,ops:boolean){
   show("");
   setBatch(current=>current&&{...current,counts:current.counts.map(row=>row.name===name?{...row,ops}:row)});
 }
 async function submit(input:Parameters<typeof save>[0]){
   setBusy(true);show("");
   try{const error=await save(input);show(error);if(!error){setBatch(undefined)}}
   catch{show("Save failed. Refresh and check your totals.")}
   finally{setBusy(false)}
 }
 return <section className="dailyEditor">
   <h3>Import CSV</h3>
   {    importer?<strong>CSV locked · Imported by {importer} · {day}</strong>:!staff?<p>Only authorised importers can upload assignments.</p>:
    <div>
     <p>Choose the complete export for {day}. Each sales assignment in column F (Assigned To) counts once, including reassignments. File dates are ignored.</p>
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
       {rows.map(({name,leads,ops},i)=>{
         const account=email(name,i);
         return <div className="leadRow" key={name}>
           <span>{name}<small>{account||(ops?"Ops · excluded":unlinked?"Unlinked · counted under CSV name only":"No sales account linked")}</small></span>
           <b>{leads} {leads===1?"lead":"leads"}</b>
           {!account&&<label className="opsChoice">
             <input type="checkbox" aria-label={"Exclude "+name+" as Ops"} checked={!!ops} disabled={busy}
               onChange={e=>toggleOps(name,e.target.checked)}/>Exclude as Ops
           </label>}
         </div>;
       })}
       <div className="importReview" aria-live="polite">
         <strong>{total} sales assignments · {included.length} recipients</strong>
         <p>{excluded} Ops assignments excluded · {batch.skipped} blank</p>
         {!total?<p>No sales assignments to import. The day is still open.</p>:
           unresolved&&<p>Mark only Operations staff as Ops. For any missing salesperson, ask your administrator to link their account before importing.</p>}
       </div>
       <button disabled={busy||!total||unresolved} onClick={()=>submit({counts:batch.counts})}>Import &amp; lock for {day}</button>
     </>}
    </div>}
   <p role="status">{busy?"Saving…":error}</p>
 </section>
}
