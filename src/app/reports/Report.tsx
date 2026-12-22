"use client";
import React, {useState} from "react";
import type {summary} from "@/lib/report";

function format(date:string) {
  return new Date(date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}

export default function Report({date,end,data}:{date:string;end:string;data:ReturnType<typeof summary>}) {
  const [filter,setFilter]=useState("");
  const [start,setStart]=useState(date);
  const [until,setUntil]=useState(end);
  const people=Array.from(new Set([...data.entries.map(e=>e.email),...data.missing]));
  const visible=people.filter(email=>!filter||filter===email);
  const entries=data.entries.filter(e=>!filter||e.email===filter);
  const missing=data.missing.filter(email=>!filter||email===filter).length;
  const total=entries.reduce((n,e)=>n+e.pax,0);
  const trips=new Set(entries.map(e=>e.departureId??"row"+e.id)).size;
  return <main className="salesReport">
    <header><div><h1 className="reportHeading">Sales report</h1>
      <p>New passengers credited by sales date · Malaysia time</p></div>
      <button onClick={()=>window.print()}>Print / Save PDF</button></header>
    <form>
      <label>From<input name="date" required type="date" value={start} onChange={e=>{
        const next=e.target.value;
        if(start===until||until<next) setUntil(next);
        setStart(next);
      }}/></label>
      <label>Through<input name="end" required type="date" min={start} value={until} onChange={e=>setUntil(e.target.value)}/></label>
      <button>Apply dates</button>
      <label>Salesperson<select value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="">All staff</option>{people.map(email=><option key={email}>{email}</option>)}
      </select></label>
      <a href="/reports">Today</a>
    </form>
    <article>
      <header><img src="/irkaz-logo.png" alt="Irkaz Travel & Tours"/>
        <div><h2>Umrah Sales Update</h2>{format(date)}{date!==end && " – "+format(end)}</div>
      </header>
      <section key={filter}>
        <div><label>Total Leads Ads<input type="number" min="0" placeholder="—"/></label>
        <label>Total Calls<input type="number" min="0" placeholder="—"/></label></div>
        <p>Optional print fields · Cleared when you change filters or reload</p>
      </section>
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
