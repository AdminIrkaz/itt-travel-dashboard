export type Daily={email:string;day:string;leads:number|null;calls:number|null};
export function dailyCounts(form:FormData){
  const values=["leads","calls"].map(k=>String(form.get(k)??""));
  if(!values.every(s=>/^\d{1,7}$/.test(s)))return null;
  return {leads:Number(values[0]),calls:Number(values[1])};
}
export function dailyTotal(rows:Daily[],filter:string){
  const selected=rows.filter(row=>!filter||row.email===filter);
  if(!selected.length)return {leads:"—",calls:"—"};
  const total=(key:"leads"|"calls")=>selected.some(r=>r[key]!=null)?String(selected.reduce((n,r)=>n+(r[key]??0),0)):"—";
  return {leads:total("leads"),calls:total("calls")};
}
