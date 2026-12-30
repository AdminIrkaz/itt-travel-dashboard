"use client";
import {useState,useTransition} from "react";
import {clock,defaultTime,minutes,validTime} from "@/lib/report-time";
import {saveSchedule} from "./actions";

export default function ScheduleForm({saved,version,day}:{saved:string;version:number;day:string}){
  const [time,setTime]=useState(saved);
  const [message,setMessage]=useState("");
  const [pending,start]=useTransition();
  const [hour,minute]=time.split(":");
  const h=Number(hour);
  const period=h<12?"AM":"PM";
  function change(value:number,m=minute){
    setTime(String(value).padStart(2,"0")+":"+m);
    setMessage("");
  }
  return <form onSubmit={event=>{
    event.preventDefault();
    if(pending||time===saved||!validTime(time))return;
    setMessage("");
    start(async()=>{
      try{
        const result=await saveSchedule(time,version,day);
        setMessage(result.error||"Saved. The daily cutoff will be "+clock(time)+" from tomorrow.");
      }catch{setMessage("Could not confirm the change. Refresh to check the saved time.")}
    });
  }}>
    <fieldset disabled={pending}>
      <label>Hour<select value={h%12||12} onChange={e=>change(Number(e.target.value)%12+(period==="PM"?12:0))}>
        {Array.from({length:12},(_,i)=><option key={i}>{i+1}</option>)}
      </select></label>
      <label>Minute<select value={minute} onChange={e=>change(h,e.target.value)}>
        {minutes.map(m=><option key={m}>{m}</option>)}
      </select></label>
      <label>AM / PM<select value={period} onChange={()=>change((h+12)%24)}>
        <option>AM</option><option>PM</option>
      </select></label>
    </fieldset>
    <div className="scheduleActions">
      <button type="submit" className="btn primary" disabled={pending||saved===time||!validTime(time)}>{pending?"Saving…":"Save schedule"}</button>
      <button type="button" className="btn" disabled={pending||time===defaultTime} onClick={()=>{setTime(defaultTime);setMessage("")}}>Reset to 6 PM</button>
    </div>
    <p role="status">{!validTime(time)?"Choose 12:15 AM or later to allow time for submissions.":message}</p>
  </form>;
}
