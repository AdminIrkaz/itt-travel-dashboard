"use server";
import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {directory,malaysiaDay,match,type Counts} from "@/lib/assignments";
import {revalidatePath} from "next/cache";

export async function record(day:string,input:{calls:number}|{counts:Counts}){
  if(process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import" && process.env.VERCEL_ENV==="preview")return "Demo only.";
  const user=await getUser();
  if(!user)return "Sign in again.";
  const actorEmail=user.email.toLowerCase();
  if(day!==malaysiaDay())return "Only today’s report can be updated.";
  const importing="counts" in input;
  if(importing && !process.env.LEADS_IMPORTERS?.toLowerCase().split(",").map(s=>s.trim()).includes(actorEmail))return "Importer access required.";
  if(!importing && (!Number.isInteger(input.calls)||input.calls<0||input.calls>9999999))return "Invalid calls.";
  try{
    const data=importing?{action:"LEADS_IMPORT",detail:{day,items:match(input.counts,directory(process.env.LEADS_STAFF_MAP||"{}")),message:"Imported assignments · "+day}}:
      {action:"DAILY_CALLS",detail:{day,calls:input.calls,message:"Calls · "+day+" · "+input.calls}};
    const saved=await prisma.$transaction(async tx=>{
      // Serialize the check and append across tabs and server instances.
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"lead-report:"+day}))`;
      const existing=await tx.auditLog.findFirst({where:{
        action:{in:importing?["LEADS_IMPORT"]:["DAILY_CALLS","DAILY_LEADS"]},
        ...(importing?{}:{actorEmail:{equals:actorEmail,mode:"insensitive" as const}}),
        detail:{path:["day"],equals:day}
      }});
      if(existing||day!==malaysiaDay())return false;
      await tx.auditLog.create({data:{actorEmail,...data}});
      return true;
    },{isolationLevel:"ReadCommitted"});
    revalidatePath("/reports");
    return saved?"":"Already locked or day ended. Refresh the report.";
  }catch{return "Unable to save. Check staff mappings and connection."}
}
