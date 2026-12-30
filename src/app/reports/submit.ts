"use server";
import {clock,cutoffFor} from "@/lib/report-time";
import {timeForDay} from "@/lib/report-schedule";
import {enabled} from "@/lib/manager-delivery";

import {getUser} from "@/lib/auth";
import {canManageReports} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import {fingerprint} from "@/lib/submission";
import {malaysiaDay} from "@/lib/assignments";
import {reportRange} from "@/lib/report";
import {loadReport} from "./load";
import {revalidatePath} from "next/cache";

export async function submitReport(date:string,end:string,expected:string){
  const user=await getUser();
  if(!user||!canManageReports(user.email))return "Manager access required.";
  if(!reportRange(date)||!reportRange(end)||date>end||end>malaysiaDay())return "Choose a period ending today or earlier.";
  const snapshot=await loadReport(date,end);
  const hash=fingerprint(date,end,snapshot);
  if(!hash||hash!==expected)return "Report changed. Refresh and review before submitting.";
  const time=enabled(process.env)&&date===end&&date===malaysiaDay()?await timeForDay(date):null;
  const period=date+"_"+end;
  const submittedAt=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"submit:"+period}))`;
    const latest=await tx.auditLog.findFirst({where:{action:"REPORT_SUBMITTED",detail:{path:["period"],equals:period}},orderBy:{id:"desc"}});
    if((latest?.detail as {hash?:string}|null)?.hash===hash)return latest!.createdAt;
    const saved=await tx.auditLog.create({select:{createdAt:true},data:{actorEmail:user.email,action:"REPORT_SUBMITTED",
      detail:{period,hash,snapshot:JSON.parse(JSON.stringify(snapshot)),message:"Combined Leads Report · "+date+" – "+end}}});
    return saved.createdAt;
  },{isolationLevel:"ReadCommitted"});
  revalidatePath("/reports");
  if(time&&submittedAt<=cutoffFor(date,time))return "Submitted for "+clock(time)+" delivery.";
  return "Submitted in the dashboard. No email sent.";
}
