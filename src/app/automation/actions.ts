"use server";
import {revalidatePath} from "next/cache";
import {getUser} from "@/lib/auth";
import {malaysiaDay} from "@/lib/assignments";
import {canManageReports} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import {clock,validTime} from "@/lib/report-time";
import {savedTime,scheduleAction} from "@/lib/report-schedule";

export async function saveSchedule(time:string,version:number,day:string){
  const user=await getUser();
  if(!user||!canManageReports(user.email))return {error:"Manager access required."};
  if(!validTime(time))return {error:"Choose a time from 12:15 AM through 11:45 PM in 15-minute steps."};

  const result=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext('report-schedule'))`;
    const latest=await tx.auditLog.findFirst({where:{action:scheduleAction},orderBy:{id:"desc"},select:{id:true,detail:true}});
    const now=new Date();
    if(day!==malaysiaDay(now)||(latest?.id??0)!==version){
      return {error:"The schedule or date has changed. Refresh the page before editing."};
    }
    if(savedTime(latest)!==time){
      await tx.auditLog.create({data:{actorEmail:user.email,createdAt:now,action:scheduleAction,
        detail:{time,message:"Daily Leads Report · "+clock(time)+" Malaysia time from the following day"}}});
    }
    return {error:""};
  },{isolationLevel:"ReadCommitted"});
  if(!result.error){
    revalidatePath("/automation");
    revalidatePath("/reports");
  }
  return result;
}
