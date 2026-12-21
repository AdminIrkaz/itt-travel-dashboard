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

export function summary(rows: {id:number; detail:unknown}[]) {
  let incomplete = 0;
  const entries = rows.flatMap(({id,detail}) => {
    const d = detail as Record<string,unknown> | null;
    if (typeof d?.creditEmail !== "string") return [];
    if (typeof d.pax !== "number" || !Number.isSafeInteger(d.pax) || d.pax <= 0) {
      incomplete++;
      return [];
    }
    const name = d.creditEmail.split("@")[0].split(/[._-]+/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");
    return [{id,name,pax:d.pax,departure:String(d.departure),pkg:String(d.pkg),room:String(d.roomType || "")}];
  });
  return {entries,incomplete,total:entries.reduce((n,e)=>n+e.pax,0)};
}
