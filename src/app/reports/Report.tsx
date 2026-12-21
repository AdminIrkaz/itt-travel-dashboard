"use client";
import React from "react";
import type {summary} from "@/lib/report";

function format(date:string,month:"short"|"long") {
  return new Date(date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month,year:"numeric",timeZone:"UTC"});
}

export default function Report({date,data}:{date:string;data:ReturnType<typeof summary>}) {
  return <main className="salesReport">
    <nav><a href="/">← Dashboard</a>
      <form><input aria-label="Sales date, Malaysia time" name="date" type="date" defaultValue={date} required/>
      <button>Load report</button></form>
      <button onClick={()=>window.print()}>Print / PDF</button>
    </nav>
    <aside>Malaysia time · Load again after saving trips. Leads, engaged and calls are optional print fields. Reloading clears them.</aside>
    <article>
      <img src="/irkaz-logo.png" alt="Irkaz Travel & Tours"/>
      <h1>Umrah Sales Update</h1>
      <h2><time>{format(date,"short")}</time></h2>
      {["Total Leads Ads","Total Engaged","Total Calls"].map(label=>
        <label key={label}>{label}<input type="number" min="0" placeholder="—" aria-label={label}/></label>)}
      <section><strong>Deposit</strong><b>{data.total} Pax</b></section>
      {!!data.incomplete && <p>Partial total · {data.incomplete} earlier sales updates lack recorded quantities.</p>}
      {!data.entries.length && <p>No itemised sales recorded for this date.</p>}
      {data.entries.map(e=><div className="sale" key={e.id}>
        <span aria-hidden="true">✓</span>
        <div><strong>{e.name} — {e.pax} pax</strong><br/>{format(e.departure,"long")}<br/>{e.pkg}{e.room && " · "+e.room}</div>
      </div>)}
      <footer/>
    </article>
  </main>;
}
