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
    const name = email.split("@")[0].split(/[._-]+/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");
    const room = String(d.roomType || "");
    groups.set(key,{id,email,name,departureId:departureId??null,pax:(previous?.pax??0)+d.pax,
      departure:String(d.departure),pkg:String(d.pkg),sector:String(d.sector||""),
      room:previous && previous.room!==room ? "Mixed rooms" : room});
  }
  const entries = Array.from(groups.values()).sort((a,b)=>a.email.localeCompare(b.email)||
    a.departure.localeCompare(b.departure)||a.id-b.id);
  return {entries,missing,incomplete:missing.length,total:entries.reduce((n,e)=>n+e.pax,0)};
}
