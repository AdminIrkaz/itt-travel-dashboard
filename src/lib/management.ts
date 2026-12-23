import type {Daily} from "./daily";
import type {summary} from "./report";

export function isManager(email:string,list=""){
  return !!email.trim() && list.split(",").some(v=>v.trim().toLowerCase()===email.trim().toLowerCase());
}
export function reportName(name:string|undefined,index:number){
  return name?.trim()&&!name.includes("@")?name.trim():"Salesperson "+(index+1);
}
export function sampleReport(day:string,items?:{name:string;email:string;leads:number}[]){
  const people=items?.length?items:["Aina","Hafiz","Sara","Danish"].map((name,i)=>({
    name,email:"agent"+(i+1)+"@example.test",leads:[22,21,20,1][i]
  }));
  const daily:Daily[]=people.map(({email,leads})=>({email,leads,day}));
  const trips=[
    {departure:"2027-06-16",pkg:"Premium 12D",room:"Triple",pax:3},
    {departure:"2027-07-21",pkg:"Classic 10D",room:"Twin",pax:2},
    {departure:"2027-08-12",pkg:"Premium 12D",room:"Quad",pax:4}
  ];
  const entries=[0,1,2,0].map((agent,i)=>{
    const person=people[agent%people.length];
    const trip=i===3?1:i;
    return {...trips[trip],id:i+1,departureId:trip+1,sector:"KUL",email:person.email,name:person.name};
  });
  if(people.length===1){entries[1].pax+=entries.pop()!.pax}
  return {daily,labels:Object.fromEntries(people.map(p=>[p.email,p.name])),result:{
    entries,missing:[] as string[],incomplete:0,total:entries.reduce((n,e)=>n+e.pax,0)
  } satisfies ReturnType<typeof summary>};
}

export function personalReport(daily:Daily[],sales:ReturnType<typeof summary>,email:string){
  const own=(address:string)=>address.toLowerCase()===email.toLowerCase();
  const entries=sales.entries.filter(r=>own(r.email));
  const missing=sales.missing.filter(own);
  return {daily:daily.filter(r=>own(r.email)),result:{
    entries,missing,incomplete:missing.length,total:entries.reduce((n,r)=>n+r.pax,0)
  }};
}
