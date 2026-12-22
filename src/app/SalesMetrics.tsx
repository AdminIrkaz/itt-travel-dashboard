"use client";

import PngButton from "./PngButton";
import {dashboardReport} from "@/lib/a4";
import React, {useEffect, useState} from "react";
import {createPortal} from "react-dom";
import {salesMetrics, type Cabin} from "@/lib/metrics";
import type {ClientRow} from "@/lib/departures";
import "./metrics.css";

type Host = HTMLElement & { filteredTrips?:ClientRow[] };

export function MetricsCard({rows}:{rows:ClientRow[]}) {
  const [cabin,select]=useState<Cabin>("All");
  const {target,achieved,watch,balance,percent}=salesMetrics(rows,cabin);
  const fill=Math.min(100,percent??0);
  const stats=[
    ["Seat target",target,"M4 20V4h10l5 4-5 4H4"],
    ["Achieved",achieved,"M4 13l5 5L20 6"],
    [balance<0?"Above target":"Seats remaining",Math.abs(balance),"M4 4v10h16V4M4 10h16M6 14v6m12-6v6"],
    ["Below 50%",watch,"M12 3L2 21h20zM12 10v4m0 3v1"]
  ] as const;
  const targetNode=typeof document==="undefined"?null:document.getElementById("dashboardPng");
  return <section className="salesMetrics" aria-label="Departure sales metrics">
    {targetNode&&createPortal(<PngButton build={()=>{
      const filters=["yearFilter","statusFilter","search"].map(id=>
        (document.getElementById(id) as HTMLInputElement).value).filter(v=>v && v!=="all");
      return dashboardReport(rows,cabin,[document.getElementById("authInfo")?.dataset.label,...filters].filter(Boolean).join(" · "));
    }}/>,targetNode)}
    <div className="metricSummary">
      <header><h2>Sales overview</h2>
        <div role="group" aria-label="Seat category">
          {(["All","E","B","FIT"] as const).map(k=>
            <button key={k} aria-pressed={k===cabin} onClick={()=>select(k)}>{k}</button>)}
        </div>
      </header>
      <dl>{stats.map(([label,value,path])=>
        <div key={label}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>
          <dt>{label}</dt><dd>{value.toLocaleString("en-GB")}</dd>
        </div>)}</dl>
    </div>
    <div className="goalPanel" aria-live="polite">
      <div className="goalRing" style={{background:'conic-gradient(#007052 '+fill+'%, #eee6d0 0)'}}>
        <div><strong>{percent===null?"—":percent+"%"}</strong>Achieved</div>
      </div>
      <div><h2>{cabin==="All"?"Overall":cabin} target</h2>
        <p>{rows.length===0?"No matching departures":!target?"No seat target set":achieved.toLocaleString("en-GB")+" of "+target.toLocaleString("en-GB")+" seats"}</p>
        <div className="seatTrack" aria-hidden="true"><div style={{width:fill+"%"}}/></div>
        <small>{rows.length} {rows.length===1?"departure":"departures"} in view</small>
      </div>
    </div>
  </section>;
}

export default function SalesMetrics() {
  const [host,setHost]=useState<Host|null>(null);
  const [rows,setRows]=useState<ClientRow[]>();
  useEffect(()=>{
    const node=document.getElementById("salesMetrics") as Host|null;
    if(!node) return;
    const sync=()=>setRows(node.filteredTrips);
    setHost(node);
    sync();
    node.addEventListener("tripsChanged",sync);
    return ()=>node.removeEventListener("tripsChanged",sync);
  },[]);
  return host && rows ? createPortal(<MetricsCard rows={rows}/>,host) : null;
}
