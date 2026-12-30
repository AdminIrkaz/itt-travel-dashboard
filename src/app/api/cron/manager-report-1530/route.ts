import {runManagerReport} from "../manager-report/run";
import {enabled,reportInboxes} from "@/lib/manager-delivery";
import {approvedInboxes} from "@/lib/early-report";

export const dynamic="force-dynamic";
export const maxDuration=60;

export async function GET(request:Request){
  return runManagerReport(request,true);
}

// A deployment readiness probe only. No sends, database access or configuration values.
export function HEAD(){
  const env=process.env;
  const ready=enabled(env)&&env.CRON_SECRET&&env.LEADS_FROM_EMAIL&&env.RESEND_API_KEY&&
    env.VERCEL_PROJECT_PRODUCTION_URL&&approvedInboxes(reportInboxes(env.LEADS_REPORT_RECIPIENTS));
  const expired=Date.now()>=Date.parse("2026-12-30T16:30:00+08:00");
  return new Response(null,{status:expired?410:ready?204:503,headers:{"Cache-Control":"no-store"}});
}
