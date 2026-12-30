type Counts = { achievedE: number; achievedB: number; achievedFIT: number };
export function sale(next: Counts, previous: Counts | undefined, room: unknown) {
  const pax = (["achievedE","achievedB","achievedFIT"] as const)
    .reduce((n,k) => n + Math.max(0, next[k] - (previous?.[k] ?? 0)), 0);
  const roomType = typeof room === "string" && ["Single","Double","Triple","Quad","Other"].includes(room) ? room : "";
  return { pax, roomType };
}

export function reportRange(date: string) {
  const start = new Date(date + "T00:00:00+08:00");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+start) ||
      new Date(+start + 8*3600000).toISOString().slice(0,10) !== date) return null;
  return {gte:start, lt:new Date(+start + 86400000)};
}

export const unassigned="unassigned:legacy";

// Earlier updates recorded only describeChanges() text.
function previousIncrease(message:unknown){
  if(typeof message!=="string")return 0;
  const parts=message.split(" · Achieved credit: ")[0].split("; ");
  if(parts.some(part=>/^(Package|Sector|Flight):/.test(part)))return 0;
  let pax=0;
  const seen=new Set<string>();
  for(const part of parts){
    const match=/^Achieved (E|B|FIT): (\d+) → (\d+)$/.exec(part);
    if(!match)continue;
    if(seen.has(match[1]))return 0;
    seen.add(match[1]);
    pax+=Math.max(0,Number(match[3])-Number(match[2]));
  }
  return Number.isSafeInteger(pax)?pax:0;
}

export function auditSales(
  rows:{id:number;actorEmail:string;action:string;departureId:number|null;detail:unknown}[],
  isManager:(email:string)=>boolean
){
  return summary(rows.flatMap(row=>{
    const d=row.detail as Record<string,unknown>|null;
    if(!d||!/^202[67]-/.test(String(d.departure))||!["UPDATED","ADDED"].includes(row.action))return [];
    // An explicit assignment always wins. Never credit the person viewing the report.
    const assigned=typeof d.creditEmail==="string"&&d.creditEmail.includes("@")?d.creditEmail:null;
    const actor=row.actorEmail.trim().toLowerCase();
    const creditEmail=assigned??(actor.includes("@")&&isManager(actor)?actor:unassigned);
    const pax=d.pax??(row.action==="UPDATED"?previousIncrease(d.message):0);
    if(!assigned&&(typeof pax!=="number"||!Number.isSafeInteger(pax)||pax<=0))return [];
    return [{...row,detail:{...d,creditEmail,pax}}];
  }));
}

type Entry = {
  id:number; email:string; name:string; pax:number; departure:string;
  pkg:string; room:string; sector:string; departureId:number|null;
};
export function summary(rows: {id:number; departureId?:number|null; detail:unknown}[]) {
  const groups = new Map<string,Entry>();
  const missing:string[] = [];
  for (const {id,departureId,detail} of rows) {
    const d = detail as Record<string,unknown> | null;
    if (typeof d?.creditEmail !== "string") continue;
    const email = d.creditEmail.trim().toLowerCase();
    if (typeof d.pax !== "number" || !Number.isSafeInteger(d.pax) || d.pax <= 0) {
      missing.push(email);
      continue;
    }
    const key = JSON.stringify([email,departureId ?? "record-"+id]);
    const previous = groups.get(key);
    const name = email===unassigned?"Unassigned salesperson":email.split("@")[0].split(/[._-]+/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");
    const room = String(d.roomType || "");
    groups.set(key,{id,email,name,departureId:departureId??null,pax:(previous?.pax??0)+d.pax,
      departure:String(d.departure),pkg:String(d.pkg),sector:String(d.sector||""),
      room:previous && previous.room!==room ? "Mixed rooms" : room});
  }
  const entries = Array.from(groups.values()).sort((a,b)=>a.email.localeCompare(b.email)||
    a.departure.localeCompare(b.departure)||a.id-b.id);
  return {entries,missing,incomplete:missing.length,total:entries.reduce((n,e)=>n+e.pax,0)};
}
