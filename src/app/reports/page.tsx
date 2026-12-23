import {combine,directory,malaysiaDay} from "@/lib/assignments";
import {Prisma} from "@prisma/client";
import {displayName} from "@/lib/profile";
import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {reportRange, summary} from "@/lib/report";
import Sidebar from "../Sidebar";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string;end?:string}>}) {
  const today=malaysiaDay();
  if(process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import"){
    return <Report demo daily={[]} owner="agent1@example.test" staff={{}} importer="" today={today} date={today} end={today}
      data={{entries:[],missing:[],incomplete:0,total:0}}/>;
  }
  const user = await getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const date = params.date || today;
  const end = params.end || date;
  const from = reportRange(date), to = reportRange(end);
  if (!from || !to || date>end) redirect("/reports");
  const rows = await prisma.auditLog.findMany({
    where:{createdAt:{gte:from.gte,lt:to.lt},action:{in:["ADDED","UPDATED"]},
      detail:{path:["creditEmail"],string_contains:"@"}},
    select:{id:true,departureId:true,detail:true},orderBy:{id:"asc"}
  });
  const events=await prisma.$queryRaw<{action:string;actorEmail:string;detail:unknown}[]>`
    SELECT action,"actorEmail",detail FROM "AuditLog"
    WHERE action IN ('DAILY_LEADS','DAILY_CALLS','LEADS_IMPORT')
      AND detail->>'day' BETWEEN ${date} AND ${end} ORDER BY id ASC
  `;
  const daily=combine(events);
  const importer=events.find(e=>e.action==="LEADS_IMPORT")?.actorEmail||"";
  const allowed=process.env.LEADS_IMPORTERS?.toLowerCase().split(",").map(s=>s.trim()).includes(user.email.toLowerCase());
  let staff=null;
  if(allowed)try{staff=Object.fromEntries(directory(process.env.LEADS_STAFF_MAP||"{}"))}catch{staff=null}
  const result=summary(rows);
  const emails=[...new Set(result.entries.map(e=>e.email))];
  if(emails.length){
    // Limit the lookup to credited addresses. Never send account metadata to the browser.
    const names=await prisma.$queryRaw<{email:string;name:string|null}[]>`
      SELECT lower(email) AS email, raw_user_meta_data->>'crm_display_name' AS name
      FROM auth.users WHERE lower(email) IN (${Prisma.join(emails)}) AND deleted_at IS NULL
    `;
    const byEmail=new Map(names.map(row=>[row.email,displayName(row.name)]));
    for(const entry of result.entries) entry.name=byEmail.get(entry.email)||entry.name;
  }
  return <div className="crm"><Sidebar email={user.email} report/>
    <Report staff={staff} importer={importer} daily={daily} owner={user.email.toLowerCase()} today={today} key={date+end} date={date} end={end} data={result}/>
  </div>;
}
