import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {malaysiaDay} from "@/lib/assignments";
import {canManageReports} from "@/lib/import-access";
import {enabled,reportInboxes} from "@/lib/manager-delivery";
import {prisma} from "@/lib/prisma";
import {savedTime,scheduleAction,timeForDay} from "@/lib/report-schedule";
import {clock} from "@/lib/report-time";
import Sidebar from "../Sidebar";
import ScheduleForm from "./ScheduleForm";
import "./automation.css";

export const dynamic="force-dynamic";

export default async function AutomationPage(){
  const user=await getUser();
  if(!user)redirect("/login");
  if(!canManageReports(user.email))redirect("/reports");

  const today=malaysiaDay();
  const [active,latest]=await Promise.all([
    timeForDay(today),
    prisma.auditLog.findFirst({where:{action:scheduleAction},orderBy:{id:"desc"},
      select:{id:true,detail:true,createdAt:true,actorEmail:true}})
  ]);
  const saved=savedTime(latest);
  const env=process.env;
  const recipients=reportInboxes(env.LEADS_REPORT_RECIPIENTS);
  const delivery=env.VERCEL_ENV!=="production"?"Preview · Sending off":
    !enabled(env)?"Sending off":!env.RESEND_API_KEY||!env.CRON_SECRET||!env.LEADS_FROM_EMAIL||
    !env.VERCEL_PROJECT_PRODUCTION_URL||recipients?.length===0?"Setup incomplete":"Sending enabled";
  const changed=latest?.createdAt.toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",dateStyle:"medium",timeStyle:"short"});

  return <div className="crm">
    <Sidebar email={user.email} automation/>
    <main className="automation">
      <header><div><h1>Automation settings</h1><p>Daily Leads Report · Malaysia time (UTC+8)</p></div>
        <a href="/reports/mail">Email activity →</a></header>
      <section className="scheduleHero">
        <div><span>Today’s cutoff</span><strong>{clock(active)}</strong></div>
        <div><span>From tomorrow</span><strong>{clock(saved)}</strong></div>
        <b>{delivery}</b>
      </section>
      <div className="automationColumns">
        <section>
          <h2>Daily send time</h2>
          <p>Changes start tomorrow. Today’s deadline stays at {clock(active)}.</p>
          <ScheduleForm saved={saved} version={latest?.id??0} day={today}/>
          <small>{latest?"Updated "+changed+" by "+latest.actorEmail:"Using the default schedule."}</small>
        </section>
        <section>
          <h2>Report delivery</h2>
          <p>Each day, the latest combined report submitted by the cutoff is emailed to each recipient. If no report is submitted, they get a reminder.</p>
          <h3>Recipients</h3>
          {recipients===null?<p>Eligible manager accounts</p>:recipients.length?
            <ul>{recipients.map(address=><li key={address}>{address}</li>)}</ul>:<p>Check the recipient list in Vercel.</p>}
          <small>Vercel controls recipients and email activation. Saving a time does not turn sending on.</small>
          <a href="/reports">Open Leads Report →</a>
        </section>
      </div>
    </main>
  </div>;
}
