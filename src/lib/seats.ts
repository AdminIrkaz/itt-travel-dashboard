import type {Branch} from "./branches";
export const hour=3600000;
export type Entry={
  id:number; branch:Branch; agent:string; pax:number; created:number;
  state:"Held"|"Confirmed"|"Cancelled"|"FIT requested"|"Quoted"; rate?:number;
};
export type Trip={name:string;date:string;capacity:number;entries:Entry[]};
export type Action=
  |{type:"Book"|"FIT";branch:Branch;agent:string;pax:number}
  |{type:"Deposit"|"Cancel"|"Accept"|"Quote";id:number;rate?:number};
export function status(row:Entry,now:number){
  return row.state==="Held" && now>=row.created+72*hour?"Expired":row.state;
}
export function totals(trip:Trip,now:number,branch?:Branch){
  let confirmed=0,held=0,extra=0;
  for(const row of trip.entries){
    const state=status(row,now);
    if(row.rate && (state==="Held"||state==="Confirmed"))extra+=row.pax;
    if(branch && branch!==row.branch)continue;
    if(state==="Confirmed")confirmed+=row.pax;
    if(state==="Held")held+=row.pax;
  }
  const capacity=trip.capacity+extra;
  return {capacity,confirmed,held,available:capacity-confirmed-held};
}
export function apply(trip:Trip,a:Action,now:number):Trip{
  if("pax" in a){
    if(!Number.isSafeInteger(a.pax)||a.pax<1||a.pax>999||!a.agent.trim())throw Error("Choose an agent and enter 1–999 pax.");
    if(a.type==="Book" && a.pax>totals(trip,now).available)throw Error("Insufficient seats. Request FIT availability or reduce pax.");
    const entry:Entry={id:trip.entries.length+1,branch:a.branch,agent:a.agent,pax:a.pax,created:now,state:a.type==="Book"?"Held":"FIT requested"};
    return {...trip,entries:[...trip.entries,entry]};
  }
  const row=trip.entries.find(r=>r.id===a.id);
  if(!row)throw Error("Booking missing.");
  const state=status(row,now);
  let next:Entry={...row};
  if(a.type==="Deposit" && state==="Held")next.state="Confirmed";
  else if(a.type==="Cancel" && state!=="Expired" && state!=="Cancelled")next.state="Cancelled";
  else if(a.type==="Quote" && state==="FIT requested"){
    if(!a.rate||!Number.isFinite(a.rate)||a.rate<=0)throw Error("Enter the current rate per passenger.");
    next={...row,state:"Quoted",rate:a.rate};
  }else if(a.type==="Accept" && state==="Quoted")next={...row,state:"Held",created:now};
  else throw Error("Booking has expired or changed. Review the latest status.");
  return {...trip,entries:trip.entries.map(r=>r.id===row.id?next:r)};
}
