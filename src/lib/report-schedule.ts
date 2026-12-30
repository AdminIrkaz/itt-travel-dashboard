import {prisma} from "./prisma";
import {cutoffFor,defaultTime,validTime} from "./report-time";

export const scheduleAction="REPORT_SCHEDULE";

export function savedTime(row:{detail:unknown}|null){
  const time=(row?.detail as {time?:unknown}|null)?.time;
  if(row&&!validTime(time))throw Error("Invalid stored report schedule");
  return typeof time==="string"?time:defaultTime;
}

// Use the last setting saved before the Malaysia day began. Later edits
// cannot move today's cutoff or change which snapshot is used on a retry.
export async function timeForDay(day:string){
  return savedTime(await prisma.auditLog.findFirst({
    where:{action:scheduleAction,createdAt:{lt:cutoffFor(day,"00:00")}},
    orderBy:{id:"desc"},select:{detail:true}
  }));
}
