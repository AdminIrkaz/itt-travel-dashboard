"use client";
import {useEffect,useState} from "react";
import {branches,codes,type Branch} from "@/lib/branches";
import {apply,hour,status,totals,type Trip,type Action} from "@/lib/seats";
import "./preview.css";
const staff={BGS:["Arif","Aina"],AOR:["Farah","Imran"],JHB:["Sarah","Adam"]};
const key="irkaz-seat-demo-1";
function seed(){
 const now=Date.now();
 const trips:Trip[]=[{name:"Premium 12D",date:"16 Jun 2027",capacity:40,entries:[]},{name:"Classic 10D",date:"21 Jul 2027",capacity:35,entries:[]}];
 codes.forEach((branch,i)=>{
  let t=apply(trips[0],{type:"Book",branch,agent:staff[branch][0],pax:[15,10,5][i]},now);
  t=apply(t,{type:"Deposit",id:t.entries.length},now);
  trips[0]=apply(t,{type:"Book",branch,agent:staff[branch][1],pax:[4,2,1][i]},now-(50-i*20)*hour);
 });
 return {trips,offset:0};
}
type Store=ReturnType<typeof seed>;
function read():Store{return JSON.parse(localStorage.getItem(key)||"null")??seed()}
export default function Preview(){
 const [data,set]=useState<Store>(),[clock,tick]=useState(0),[index,select]=useState(0);
 const [branch,switchTo]=useState<Branch>("BGS"),[message,notify]=useState(""),[pax,count]=useState("1");
 async function change(action:Action|"start"|"advance"|"reset"){
  try{
   await navigator.locks.request(key,()=>{
    const d=action==="reset"?seed():read();
    const now=Date.now();
    if(action==="advance")d.offset+=24*hour;
    if(typeof action==="object")d.trips[index]=apply(d.trips[index],action,now+d.offset);
    localStorage.setItem(key,JSON.stringify(d));set(d);tick(now);
    notify(typeof action==="string"?"":({Book:"Seats held for 72 hours.",Deposit:"Deposit confirmed.",FIT:"FIT request logged.",Quote:"Availability confirmed and rate quoted.",Accept:"FIT seats held for 72 hours.",Cancel:"Cancelled."})[action.type]);
   });
  }catch(e){notify((e as Error).message)}
 }
 useEffect(()=>{
  void change("start");
  const sync=()=>{set(read());tick(Date.now());notify("")};
  window.addEventListener("storage",sync);
  const timer=setInterval(()=>tick(Date.now()),1000);
  return ()=>{clearInterval(timer);window.removeEventListener("storage",sync)};
 },[]);
 if(!data)return <main role="status">{message||"Opening inventory…"}</main>;
 const trip=data.trips[index],now=clock+data.offset;
 const {capacity,confirmed,held,available}=totals(trip,now);
 const rows=trip.entries.filter(r=>r.branch===branch).reverse();
 const full=available===0;
 return <main className="seat">
  <header><img src="/irkaz-logo.png" alt="Irkaz" width="78"/><strong>Sales workspace</strong>
  <select aria-label="Branch" value={branch} onChange={e=>{switchTo(e.target.value as Branch);notify("")}}>{codes.map(c=><option key={c} value={c}>{branches[c]}</option>)}</select></header>
  <aside><span>Preview · Dummy data in this browser · Day {1+data.offset/(24*hour)}</span>
  <button onClick={()=>change("advance")}>+24 hours</button><button onClick={()=>change("reset")}>Reset demo</button></aside>
  <h1>Shared inventory</h1>
  <nav>{data.trips.map((t,i)=><button key={i} aria-pressed={i===index} onClick={()=>{select(i);notify("")}}>{t.name} · {t.date}</button>)}</nav>
  <div className="grid">
  <section><div className="line"><h2>All branches</h2><b>{full?"Full · Locked":available<=5?"Limited":"Available"}</b></div>
  <div className="numbers">{["Allotment","Achieved","On hold","Available"].map((name,i)=><div key={name}>{name}<strong>{[capacity,confirmed,held,available][i]}</strong></div>)}</div>
  <div className="meter"><i style={{width:confirmed/capacity*100+"%"}}/><i style={{width:held/capacity*100+"%"}}/></div>
  <small>{Math.round(confirmed/capacity*100)}% confirmed · Gold indicates unpaid holds</small>
  <table><thead><tr><th>Branch</th><th>Confirmed</th><th>Held</th></tr></thead><tbody>{codes.map(c=>{
    const s=totals(trip,now,c);
    return <tr key={c}><td>{branches[c]}</td><td>{s.confirmed}</td><td>{s.held}</td></tr>
  })}</tbody></table></section>
  <section><h2>{branches[branch]} · New booking</h2>
  <form key={branch} onSubmit={e=>{
   e.preventDefault();const agent=String(new FormData(e.currentTarget).get("agent"));
   const fit=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="FIT";
   void change({type:fit?"FIT":"Book",agent,pax:Number(pax),branch});
  }}>
  <label>Salesperson<select name="agent">{staff[branch].map(s=><option key={s}>{s}</option>)}</select></label>
  <label>Passengers<input type="number" required min="1" max="999" value={pax} onChange={e=>count(e.target.value)}/></label>
  <button disabled={full||Number(pax)>available} className="primary">Generate booking · Hold 72h</button>
  <button value="FIT">Request FIT seats</button></form>
  <small>FIT requires availability and a current rate. Only deposits count towards sales.</small></section></div>
  <div role="status">{message}</div>
  <section><h2>{branches[branch]} bookings</h2>
  {!rows.length&&<p>No bookings for this departure yet.</p>}
  {rows.map(row=>{
   const state=status(row,now),id=row.id;
   const mins=Math.ceil((row.created+72*hour-now)/60000);
   return <article key={index+"-"+id}><div><strong>{branch}-{index+1}{String(id).padStart(3,"0")} · {row.agent} · {row.pax} pax</strong>
   <div>{state}{row.rate?" · FIT RM "+row.rate+" / pax":""}{state==="Held"?" · "+Math.floor(mins/60)+"h "+mins%60+"m left":""}</div></div>
   {state==="Held"&&<button className="primary" onClick={()=>change({type:"Deposit",id})}>Confirm deposit</button>}
   {state==="FIT requested"&&<form onSubmit={e=>{e.preventDefault();void change({type:"Quote",id,rate:Number(new FormData(e.currentTarget).get("rate"))})}}>
   <input aria-label="Rate per passenger" type="number" min=".01" step=".01" name="rate" placeholder="RM / pax" required/><button>Verify availability & quote</button></form>}
   {state==="Quoted"&&<button onClick={()=>change({type:"Accept",id})}>Customer accepted · Hold seats</button>}
   {state!=="Cancelled"&&state!=="Expired"&&<button onClick={()=>change({type:"Cancel",id})}>Cancel</button>}</article>
  })}</section>
 </main>
}
