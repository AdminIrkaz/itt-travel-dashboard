export type Daily={email:string;day:string;leads:number|null};
export function dailyTotal(rows:Daily[],filter:string){
  const selected=rows.filter(row=>!filter||row.email===filter);
  if(!selected.length)return {leads:"—"};
  const total=(key:"leads")=>selected.some(r=>r[key]!=null)?String(selected.reduce((n,r)=>n+(r[key]??0),0)):"—";
  return {leads:total("leads")};
}
