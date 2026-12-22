"use server";
import {access} from "@/lib/access";
import {prisma} from "@/lib/prisma";
import {reportRange} from "@/lib/report";
import {dailyCounts} from "@/lib/daily";
import {revalidatePath} from "next/cache";

export async function saveDaily(_:string,form:FormData){
  const user=await access(form.get("branch"));
  if(!user||user.branch!==user.home)return "Please sign in again.";
  const day=String(form.get("day")??"");
  const range=reportRange(day);
  const counts=dailyCounts(form);
  if(!range||range.gte.getTime()>Date.now()||!counts)return "Enter whole numbers for today or a past date.";
  try{
    await prisma.auditLog.create({data:{
      branch:user.branch,actorEmail:user.email,action:"DAILY_LEADS",
      detail:{day,...counts,message:day+" · Leads Ads "+counts.leads+" · Calls "+counts.calls}
    }});
  }catch{return "Unable to save. Please try again.";}
  revalidatePath("/reports");
  return "Daily totals saved.";
}
