"use server";
import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {reportRange} from "@/lib/report";
import {dailyCounts} from "@/lib/daily";
import {revalidatePath} from "next/cache";

export async function saveDaily(_:string,form:FormData){
  const user=await getUser();
  if(!user)return "Please sign in again.";
  const day=String(form.get("day")??"");
  const range=reportRange(day);
  const counts=dailyCounts(form);
  if(!range||range.gte.getTime()>Date.now()||!counts)return "Enter whole numbers for today or a past date.";
  try{
    await prisma.auditLog.create({data:{
      actorEmail:user.email,action:"DAILY_LEADS",
      detail:{day,...counts,message:day+" · Leads Ads "+counts.leads+" · Calls "+counts.calls}
    }});
  }catch{return "Unable to save. Please try again.";}
  revalidatePath("/reports");
  return "Daily totals saved.";
}
