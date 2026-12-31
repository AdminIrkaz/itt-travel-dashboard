"use server";
import {getUser} from "@/lib/auth";
import {canImport,stagingTarget} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import {directory,malaysiaDay,prepareImport,type ImportCounts} from "@/lib/assignments";
import {revalidatePath} from "next/cache";

export async function record(day:string,input:{counts:ImportCounts}){
  if(process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import" && process.env.VERCEL_ENV==="preview")return "Demo only.";
  const user=await getUser();
  if(!user)return "Sign in again.";
  const actorEmail=user.email.toLowerCase();
  if(day!==malaysiaDay())return "Only today’s report can be updated.";
  if(!canImport(actorEmail))return "Importer access required.";
  try{
    const {items,excludedOps}=prepareImport(input.counts,directory(process.env.LEADS_STAFF_MAP||"{}"),stagingTarget());
    const message="Imported assignments · "+day+(excludedOps?" · "+excludedOps+" Ops excluded":"");
    const data={action:"LEADS_IMPORT",detail:{day,items,excludedOps,message}};
    const saved=await prisma.$transaction(async tx=>{
        // Serialize the check and append across tabs and server instances.
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"lead-report:"+day}))`;
      const existing=await tx.auditLog.findFirst({where:{
        action:"LEADS_IMPORT",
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
