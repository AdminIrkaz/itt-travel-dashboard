"use client";
import {useState} from "react";
import {submitReport} from "./submit";
export type Submission={scheduled?:boolean;hash:string;submitted:boolean;savedAt?:string;viewing:boolean};
export default function SubmitReport({card,date,end,state,dirty}:{card:React.RefObject<HTMLElement|null>;date:string;end:string;state:Submission;dirty:boolean}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const base="/reports?date="+date+"&end="+end;
  return <div className="submitReport">
    {state.scheduled&&<p>Designated recipients receive the latest submission as of 6 PM Malaysia time. Later changes stay in the dashboard.</p>}
    {!state.viewing&&<button disabled={busy||dirty||state.submitted||!state.hash} onClick={async()=>{
      setBusy(true);
      try{
        const form=new FormData();
        if(state.scheduled&&card.current){
          const {renderCardPages}=await import("@/lib/card-export");
          const images=await renderCardPages(card.current);
          if(images.length<=10&&images.reduce((n,image)=>n+image.length,0)<=4000000){
            for(const image of images)form.append("page",new Blob([image],{type:"image/png"}),"page.png");
          }
        }
        setMessage(await submitReport(date,end,state.hash,form));
      }
      catch{setMessage("Could not confirm submission. Refresh to check.")}
      finally{setBusy(false)}
    }}>{busy?"Submitting…":state.submitted?"Submitted ✓":"Submit report"}</button>}
    {state.savedAt&&<a href={state.viewing?base:base+"&view=submitted"}>{state.viewing?"Back to live report":"View submitted report"}</a>}
    <p role="status">{dirty?"Apply dates to update the report.":state.viewing?"Submitted "+state.savedAt:message||(!state.hash?"No data to submit.":"")}</p>
  </div>;
}
