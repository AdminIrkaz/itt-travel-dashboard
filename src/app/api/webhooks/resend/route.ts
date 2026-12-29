import {prisma} from "@/lib/prisma";
import {verifyEvent} from "@/lib/mail-event";

export async function POST(request:Request){
  const secret=process.env.RESEND_WEBHOOK_SECRET;
  if(!secret||process.env.VERCEL_ENV!=="production")return new Response(null,{status:404});
  let event;
  try{event=verifyEvent(await request.text(),request.headers,secret)}
  catch{return new Response(null,{status:401})}
  if(!event?.address)return new Response(null,{status:204});
  const {eventId,type,at,providerId,address,reply,files}=event;
  const inbound=type==="received";
  const sent=await prisma.auditLog.findFirst({where:{action:"REPORT_ACCEPTED",
    detail:inbound?{path:["reply"],equals:reply}:{path:["providerId"],equals:providerId}}});
  const detail=sent?.detail as {email:string;day:string;submissionId:number|null}|undefined;
  // Allow provider retries when an event arrives before the send receipt commits.
  if(!sent&&Date.now()-Date.parse(at)<60000)return new Response(null,{status:503});
  if(!sent||detail?.email!==address)return new Response(null,{status:204});
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"mail:"+eventId}))`;
    if(await tx.auditLog.findFirst({where:{action:"REPORT_MAIL_EVENT",detail:{path:["eventId"],equals:eventId}},select:{id:true}}))return;
    await tx.auditLog.create({data:{actorEmail:"resend",action:"REPORT_MAIL_EVENT",
      detail:{eventId,type,at,providerId,files,day:detail.day,submissionId:detail.submissionId,email:address,receipt:sent.id}}});
  });
  return new Response(null,{status:204});
}
