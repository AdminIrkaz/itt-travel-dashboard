"use server";
import {enabled} from "@/lib/manager-delivery";
import {attachment} from "@/lib/attachment";
import {getUser} from "@/lib/auth";
import {canManageReports} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import {fingerprint} from "@/lib/submission";
import {malaysiaDay} from "@/lib/assignments";
import {reportRange} from "@/lib/report";
import {loadReport} from "./load";
import {revalidatePath} from "next/cache";

export async function submitReport(date:string,end:string,expected:string,form:FormData){
  const user=await getUser();
  if(!user||!canManageReports(user.email))return "Manager access required.";
  if(!reportRange(date)||!reportRange(end)||date>end||end>malaysiaDay())return "Choose a period ending today or earlier.";
  const snapshot=await loadReport(date,end);
  const hash=fingerprint(date,end,snapshot);
  if(!hash||hash!==expected)return "Report changed. Refresh and review before submitting.";
  const scheduled=enabled(process.env)&&date===end&&date===malaysiaDay()&&Date.now()<=Date.parse(date+"T18:00:00+08:00");
  const content=scheduled?await attachment(form):null;
  if(scheduled&&!content&&process.env.LEADS_REPORT_RECIPIENTS!==undefined)return "PDF required for email-only recipients. Please retry or reduce the report size.";
  const period=date+"_"+end;
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"submit:"+period}))`;
    const latest=await tx.auditLog.findFirst({where:{action:"REPORT_SUBMITTED",detail:{path:["period"],equals:period}},orderBy:{id:"desc"}});
    if((latest?.detail as {hash?:string}|null)?.hash===hash)return;
    const saved=await tx.auditLog.create({data:{actorEmail:user.email,action:"REPORT_SUBMITTED",
      detail:{period,hash,snapshot:JSON.parse(JSON.stringify(snapshot)),message:"Combined Leads Report · "+date+" – "+end}}});
    if(content)await tx.auditLog.create({data:{actorEmail:user.email,action:"REPORT_ATTACHMENT",detail:{submissionId:saved.id,content}}});
  },{isolationLevel:"ReadCommitted"});
  revalidatePath("/reports");
  if(scheduled)return content?"Submitted for 6 PM delivery.":"Submitted. Managers will receive a dashboard link without a PDF.";
  return "Submitted in the dashboard. No email sent.";
}
