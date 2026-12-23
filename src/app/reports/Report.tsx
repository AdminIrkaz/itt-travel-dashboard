"use client";
import ManagerEmail from "./ManagerEmail";
import DailyForm from "./DailyForm";
import {dailyTotal,type Daily} from "@/lib/daily";
import PngButton from "../PngButton";
import {leadsReport} from "@/lib/a4";
import {record} from "./save";
import {combine,malaysiaDay,type EventRow} from "@/lib/assignments";
import React, {useEffect,useState} from "react";
import type {summary} from "@/lib/report";

function format(date:string) {
  return new Date(date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}

export default function Report({date,end,data,daily:original,owner:account,today,demo=false,staff,importer}:{demo?:boolean;staff:Record<string,string>|null;importer:string;daily:Daily[];owner:string;today:string;date:string;end:string;data:ReturnType<typeof summary>}) {

  const key="irkaz-assignments-"+today;
  const [events,setEvents]=useState<EventRow[]>([]);
  const owner=account;
  useEffect(()=>{
    function sync(){
      if(malaysiaDay()!==today){window.location.assign("/reports");return}
      if(demo)setEvents(JSON.parse(localStorage.getItem(key)||"[]"));
    }
    sync();
    const timer=setInterval(()=>{if(malaysiaDay()!==today)sync()},10000);
    window.addEventListener("storage",sync);
    return ()=>{clearInterval(timer);window.removeEventListener("storage",sync)};
  },[demo,key,today]);
  const daily=demo?combine(events):original;
  const imported=events.find(e=>e.action==="LEADS_IMPORT");
  const names=new Map(((imported?.detail as {items:{name:string;email:string}[]})?.items??[]).map(r=>[r.email,r.name]));
  async function save(input:Parameters<typeof record>[1]){
    if(!demo)return record(today,input);
    return navigator.locks.request(key,()=>{
      const rows:EventRow[]=JSON.parse(localStorage.getItem(key)||"[]");
      const action="LEADS_IMPORT";
      if(malaysiaDay()!==today||rows.some(r=>r.action===action))return "Already locked or day ended.";
      const detail={day:today,items:input.counts.map((r,i)=>({...r,email:"agent"+(i+1)+"@example.test"}))};
      const next=[...rows,{actorEmail:owner,action,detail}];
      localStorage.setItem(key,JSON.stringify(next));setEvents(next);return "";
    });
  }
  const [filter,setFilter]=useState("");
  const [start,setStart]=useState(date);
  const [until,setUntil]=useState(end);
  const people=Array.from(new Set([...data.entries.map(e=>e.email),...data.missing,...daily.map(r=>r.email)]));
  const {leads}=dailyTotal(daily,filter);
  const visible=people.filter(email=>!filter||filter===email);
  const entries=data.entries.filter(e=>!filter||e.email===filter);
  const missing=data.missing.filter(email=>!filter||email===filter).length;
  const total=entries.reduce((n,e)=>n+e.pax,0);
  const trips=new Set(entries.map(e=>e.departureId??"row"+e.id)).size;
  const report=leadsReport(entries,date===end?date:date+" to "+end,leads,
    visible.map(email=>({name:names.get(email)||email,leads:dailyTotal(daily,email).leads})),missing,filter);
  return <main className="salesReport">
    <header><div><h1 className="reportHeading">Leads Report</h1>
      <p>New passengers credited by sales date · Malaysia time</p></div>
      <div className="reportTools">
        <PngButton build={()=>report}/>
        <ManagerEmail key={filter+date+end+leads+total} demo={demo} report={report} date={date} end={end} filter={filter}/>
      </div></header>
    {demo&&<p>Preview · Imports stay in this browser. Email delivery is disabled.</p>}
    <form onSubmit={e=>{if(demo)e.preventDefault()}}>
      {!demo&&<>
      <label>From<input name="date" required type="date" value={start} onChange={e=>{
        const next=e.target.value;
        if(start===until||until<next) setUntil(next);
        setStart(next);
      }}/></label>
      <label>Through<input name="end" required type="date" min={start} value={until} onChange={e=>setUntil(e.target.value)}/></label>
      <button>Apply dates</button></>}
      <label>Salesperson<select value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="">All staff</option>{people.map(email=><option key={email}>{names.get(email)||email}</option>)}
      </select></label>
      <a href="/reports">Today</a>
    </form>
    {date===end && date===today &&
      <DailyForm day={today} staff={staff}
        importer={imported?.actorEmail||importer} save={save} demo={demo}/>}
    <article>
      <header><img src="/irkaz-logo.png" alt="Irkaz Travel & Tours"/>
        <div><h2>Leads Report</h2>{format(date)}{date!==end && " – "+format(end)}</div>
      </header>
      <section className="reportFigures">
        <div><div>Total Leads Ads<strong>{leads}</strong></div>
</div>
        <p>{filter||"All staff"} · Imported assignments</p>
      </section>
      {visible.map(email=>{
        const totals=dailyTotal(daily,email);
        return <div key={email} className="leadRow"><strong>{names.get(email)||email}</strong><span>{totals.leads} leads</span></div>
      })}
      <div className="deposit"><div>Deposit<small>{trips} {trips===1?"departure":"departures"}</small></div><b>{total} Pax</b></div>
      {!!missing && <p role="status">Partial total · {missing} earlier updates have no recorded quantity.</p>}
      {!entries.length && <p>No itemised sales for these dates. Try a wider date range.</p>}
      {visible.map(email=>{
        const rows=entries.filter(e=>e.email===email);
        if(!rows.length) return null;
        return <section className="staffSales" key={email}>
          <header><i aria-hidden="true">✓</i><div>{rows[0].name}<small>{email}</small></div>
            <b>{rows.reduce((n,e)=>n+e.pax,0)} pax</b></header>
          {rows.map(e=><div className="tripLine" key={e.id}>
            <div><strong>{format(e.departure)}</strong>
              <small>{[e.pkg,e.sector,e.room,e.departureId && "#"+e.departureId].filter(Boolean).join(" · ")}</small>
            </div><strong>{e.pax} pax</strong></div>)}
        </section>;
      })}
    </article>
  </main>;
}
