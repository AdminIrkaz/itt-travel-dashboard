import {parse} from "csv-parse/browser/esm/sync";
export type Counts={name:string;leads:number}[];
export type EventRow={actorEmail:string;action:string;detail:unknown};
export const normalize=(s:string)=>s.trim().replace(/\s+/g," ").toLowerCase();
export const malaysiaDay=(now=new Date())=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kuala_Lumpur"}).format(now);
export function scan(csv:string){
  let rows:string[][];
  try{rows=parse(csv,{bom:true,skip_empty_lines:true,trim:true})}
  catch{throw Error("Invalid CSV. Check quotes and column widths.")}
  const header=rows.shift();
  if(normalize(header?.[5]??"")!=="assigned to")throw Error("Expected Assigned To in column F.");
  const map=new Map<string,Counts[number]>();
  let skipped=0;
  for(const row of rows){
    const name=row[5].trim().replace(/\s+/g," ");
    if(!name){skipped++;continue}
    if(name.length>150)throw Error("Recipient name too long.");
    const key=normalize(name);
    const item=map.get(key)??{name,leads:0};
    item.leads++;map.set(key,item);
  }
  if(!map.size)throw Error("No recipients found.");
  return {counts:[...map.values()].sort((a,b)=>b.leads-a.leads),skipped};
}
export function directory(raw:string){
  const entries=Object.entries(JSON.parse(raw) as Record<string,unknown>);
  const map=new Map<string,string>();
  for(const [name,email] of entries){
    if(!normalize(name)||map.has(normalize(name))||typeof email!=="string"||!/^\S+@\S+\.\S+$/.test(email))throw Error("Invalid mapping");
    map.set(normalize(name),email.toLowerCase());
  }
  return map;
}
export function match(counts:Counts,staff:Map<string,string>,allowUnlinked=false){
  if(!Array.isArray(counts)||!counts.length||counts.length>500)throw Error("Invalid totals");
  const out=new Map<string,number>();
  for(const {name,leads} of counts){
    const key=normalize(name);
    if(!key||key.length>150||key.includes("\0"))throw Error("Invalid recipient");
    const email=staff.get(key)??(allowUnlinked?"unlinked: "+key.replaceAll("@"," (at) "):"");
    if(!email||!Number.isInteger(leads)||leads<1||leads>100000)throw Error("Check recipient mappings");
    out.set(email,(out.get(email)??0)+leads);
  }
  return [...out].map(([email,leads])=>({email,leads}));
}
export function combine(events:EventRow[]){
  const result=new Map<string,{day:string;email:string;leads:number|null}>();
  for(const {actorEmail,action,detail} of events){
    const {day,leads,items}=detail as {day:string;leads:number;items:{email:string;leads:number}[]};
    function get(email:string){
      const key=day+email;
      if(!result.has(key))result.set(key,{day,email,leads:null});
      return result.get(key)!;
    }
    if(action==="LEADS_IMPORT"){
      for(const item of items)get(item.email).leads=item.leads;
    }else if(action==="DAILY_LEADS")get(actorEmail.toLowerCase()).leads=leads;
  }
  return [...result.values()];
}
