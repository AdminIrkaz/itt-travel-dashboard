"use server";
import {getUser} from "@/lib/auth";
import {dailyTotal} from "@/lib/daily";
import {leadsReport} from "@/lib/a4";
import {managerPdf} from "@/lib/manager-pdf";
import {loadReport} from "./load";
import {createHash} from "node:crypto";

export async function emailManager(date:string,end:string,filter:string){
  const {LEADS_MANAGER_EMAIL:to,LEADS_FROM_EMAIL:from,RESEND_API_KEY:key}=process.env;
  if(process.env.VERCEL_ENV==="preview"||!key||!from||!to||!/^[^\s,;@<>]+@[^\s,;@<>]+\.[^\s,;@<>]+$/.test(to))return "Manager delivery is not configured.";
  const user=await getUser();
  if(!user||!process.env.LEADS_IMPORTERS?.toLowerCase().split(",").map(s=>s.trim()).includes(user.email.toLowerCase()))return "Importer access required.";
  const {daily,result}=await loadReport(date,end);
  const people=[...new Set([...result.entries.map(e=>e.email),...result.missing,...daily.map(r=>r.email)])].filter(e=>!filter||e===filter);
  if(!people.length)return "No report data for this selection.";
  const period=date===end?date:date+" to "+end;
  const report=leadsReport(result.entries.filter(e=>!filter||e.email===filter),period,dailyTotal(daily,filter).leads,
    people.map(name=>({name,leads:dailyTotal(daily,name).leads})),result.missing.filter(e=>!filter||e===filter).length,filter);
  const content=Buffer.from(await managerPdf(report)).toString("base64");
  const id=createHash("sha256").update(JSON.stringify([to,from,report])).digest("hex");
  const res=await fetch("https://api.resend.com/emails",{method:"POST",
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":id},
    body:JSON.stringify({from,to:[to],subject:"Irkaz Leads Report · "+period,
      text:report.period+"\n"+report.stats.map(([label,value])=>label+" · "+value).join("\n")+"\nPrepared by "+user.email,
      attachments:[{filename:report.filename+".pdf",content}]}),signal:AbortSignal.timeout(15000)});
  return res.ok?"Accepted for delivery to the manager.":"Email provider rejected the request.";
}
