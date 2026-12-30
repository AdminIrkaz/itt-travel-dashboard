import {timeForDay} from "@/lib/report-schedule";
import {clock,cutoffFor} from "@/lib/report-time";
import {reportEmail} from "@/lib/report-email";
import {leadsReport} from "@/lib/a4";
import {dailyTotal} from "@/lib/daily";
import type {Snapshot} from "@/lib/submission";
import {prisma} from "@/lib/prisma";
import {malaysiaDay} from "@/lib/assignments";
import {emailAllowed} from "@/lib/email-access";
import {canManageReports} from "@/lib/import-access";
import {cronAuthorized,dailyMessage,deliveryKey,enabled,recipients,reportInboxes,inboxMessage,replyAddress,sendDaily} from "@/lib/manager-delivery";

export const dynamic="force-dynamic";
export const maxDuration=60;

export async function GET(request:Request){
  const {CRON_SECRET,RESEND_API_KEY:key,LEADS_FROM_EMAIL:from,VERCEL_PROJECT_PRODUCTION_URL:host}=process.env;
  if(!cronAuthorized(request.headers.get("authorization"),CRON_SECRET))return new Response(null,{status:401});
  if(!enabled(process.env))return Response.json({disabled:true});
  const inboxes=reportInboxes(process.env.LEADS_REPORT_RECIPIENTS);
  if(!key||!from||!host)return Response.json({error:"Missing delivery configuration"},{status:503});

  const now=new Date(),day=malaysiaDay(now);
  const time=await timeForDay(day);
  const cutoff=cutoffFor(day,time);
  if(now<cutoff)return Response.json({beforeCutoff:true});

  const accounts=inboxes?[]:await prisma.$queryRaw<{email:string}[]>`
    SELECT email FROM auth.users WHERE email IS NOT NULL AND email_confirmed_at IS NOT NULL
    AND deleted_at IS NULL AND (banned_until IS NULL OR banned_until <= now())
  `;
  const targets=inboxes??recipients(accounts.map(a=>a.email),email=>emailAllowed(email)&&canManageReports(email));
  if(!targets.length)return Response.json({error:"No eligible report recipients"},{status:503});

  const saved=await prisma.auditLog.findFirst({
    where:{action:"REPORT_SUBMITTED",createdAt:{lte:cutoff},detail:{path:["period"],equals:day+"_"+day}},
    orderBy:{id:"desc"},select:{id:true,detail:true}
  });
  const snapshot=(saved?.detail as {snapshot?:Snapshot}|undefined)?.snapshot;
  const content=snapshot?reportEmail(leadsReport(snapshot.result.entries,day,
    dailyTotal(snapshot.daily,"").leads,snapshot.result.missing.length,""),"https://"+host):undefined;
  const message=(inboxes?inboxMessage:dailyMessage)(day,"https://"+host,!!saved,content,clock(time));
  let accepted=0,skipped=0;
  for(const email of targets){
    const id=deliveryKey(day,email);
    const prior=await prisma.auditLog.findFirst({where:{action:"REPORT_ACCEPTED",detail:{path:["key"],equals:id}},select:{id:true}});
    if(prior){skipped++;continue}
    const reply=replyAddress(id);
    const receipt=await sendDaily(day,email,message,{key,from,reply});
    if(receipt){
      await prisma.auditLog.create({data:{action:"REPORT_ACCEPTED",actorEmail:"scheduler",detail:{key:id,day,email,reply:reply??null,providerId:receipt.providerId,submissionId:saved?.id??null}}});
      accepted++;
    }
  }
  const failed=targets.length-accepted-skipped;
  const result={day,accepted,failed,skipped,submitted:!!saved,inline:!!content};
  console.info("Daily manager report",result);
  return Response.json(result,{status:failed||inboxes&&saved&&!content?502:200});
}
