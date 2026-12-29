"use client";
import {reportName,sampleReport} from "@/lib/management";
import SubmitReport,{type Submission} from "./SubmitReport";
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

export default function Report({submission,unlinked=false,delivery=false,manager,log,labels,date,end,data:originalData,daily:original,owner:account,today,demo=false,staff,importer}:{submission?:Submission;unlinked?:boolean;delivery?:boolean;manager:boolean;log:boolean;labels:Record<string,string>;demo?:boolean;staff:Record<string,string>|null;importer:string;daily:Daily[];owner:string;today:string;date:string;end:string;data:ReturnType<typeof summary>}) {

  const card=React.useRef<HTMLElement>(null);
  const key="irkaz-assignments-"+today;
  const [events,setEvents]=useState<EventRow[]>([]);
  const owner=account;
  useEffect(()=>{
    function sync(){
      if(malaysiaDay()!==today){window.location.assign(log?"/reports?view=log":"/reports");return}
      if(demo)setEvents(JSON.parse(localStorage.getItem(key)||"[]"));
    }
    sync();
    const timer=setInterval(()=>{if(malaysiaDay()!==today)sync()},10000);
    window.addEventListener("storage",sync);
    return ()=>{clearInterval(timer);window.removeEventListener("storage",sync)};
  },[demo,key,today,log]);

  const imported=events.find(e=>e.action==="LEADS_IMPORT");
  const items=(imported?.detail as {items:{name:string;email:string;leads:number}[]})?.items;
  const sample=demo?sampleReport(today,items):null;
  const daily=log?(demo?combine(events):original):(sample?.daily??original);
  const data=sample?.result??originalData;
  const names=new Map(Object.entries(sample?.labels??labels));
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
  people.forEach((email,i)=>names.set(email,reportName(names.get(email),i)));
  if(log)return <main className="salesReport">
    <header><div><h1 className="reportHeading">Staff log</h1><p>{format(today)} · Malaysia time</p></div>
      <a href="/reports">{manager?"Manager report":"My leads report"} →</a></header>
    {demo&&<p>Preview · Your CSV stays in this browser.</p>}
    <DailyForm unlinked={unlinked} day={today} staff={staff} importer={imported?.actorEmail||importer} save={save} demo={demo}/>
    {daily.length>0&&<article><h2>Assigned leads</h2>{daily.map(r=><div className="leadRow" key={r.email}>
      <strong>{demo?names.get(r.email):r.email}</strong><span>{r.leads} leads</span></div>)}</article>}
  </main>;
  const {leads}=dailyTotal(daily,filter);
  const visible=people.filter(email=>!filter||filter===email);
  const entries=data.entries.filter(e=>!filter||e.email===filter);
  const missing=data.missing.filter(email=>!filter||email===filter).length;
  const total=entries.reduce((n,e)=>n+e.pax,0);
  const trips=new Set(entries.map(e=>e.departureId??"row"+e.id)).size;
  const report=leadsReport(entries,(demo?"SAMPLE · ":"")+(date===end?date:date+" to "+end),leads,
    missing,names.get(filter)||"");
  return <main className="salesReport">
    <header><div><h1 className="reportHeading">Leads Report</h1>
      <p>{manager?"Manager report":"My leads and deposits"} · Malaysia time</p></div>
      <div className="reportTools">
        <a href="/reports?view=log">Staff log</a>
        {manager&&!demo&&<a href="/reports/mail">Email activity</a>}
        {manager&&<><PngButton card={card} build={()=>report}/>
        <ManagerEmail card={card} key={JSON.stringify([filter,report,labels])} demo={!delivery||!!submission?.viewing} report={report} date={date} end={end} filter={filter}/></>}
      </div></header>
    {demo&&<p className="sampleNotice">Sample departures and deposits · {imported?"Imported leads":"Sample leads"} · Email disabled</p>}
    <form onSubmit={e=>{if(demo)e.preventDefault()}}>
      {!demo&&<>
      <label>From<input name="date" required type="date" value={start} onChange={e=>{
        const next=e.target.value;
        if(start===until||until<next) setUntil(next);
        setStart(next);
      }}/></label>
      <label>Through<input name="end" required type="date" min={start} value={until} onChange={e=>setUntil(e.target.value)}/></label>
      <button>Apply dates</button></>}
      {manager&&!submission?.viewing&&<label>Salesperson<select value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="">All staff</option>{people.map(email=><option key={email}>{names.get(email)||email}</option>)}
      </select></label>}
      <a href="/reports">Today</a>
    </form>
    {submission&&!filter&&<SubmitReport card={card} state={submission} date={date} end={end} dirty={start!==date||until!==end}/>}
    {submission&&filter&&<p>Select All staff to submit the combined report.</p>}
    <article ref={card}>
      <header><img src="/irkaz-logo.png" alt="Irkaz Travel & Tours"/>
        <div><h2>Leads Report</h2>{format(date)}{date!==end && " – "+format(end)}</div>
      </header>
      <div className="leadTotal"><span>Total Leads Ads</span><strong>{leads}</strong></div>
      {!manager&&leads==="—"&&<p>No leads recorded for your account in this period.</p>}
      <div className="deposit"><div>Deposit<small>{trips} {trips===1?"departure":"departures"}</small></div><b>{total} Pax</b></div>
      {!!missing && <p role="status">Partial total · {missing} earlier updates have no recorded quantity.</p>}
      {!entries.length && <p>No itemised sales for these dates. Try a wider date range.</p>}
      {visible.map(email=>{
        const rows=entries.filter(e=>e.email===email);
        if(!rows.length) return null;
        return <section className="staffSales" key={email}>
          <header><i aria-hidden="true">✓</i><div>{names.get(email)}</div>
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
