import type {Daily} from "@/lib/daily";
import {Prisma} from "@prisma/client";
import {displayName} from "@/lib/profile";
import {redirect} from "next/navigation";
import {pageAccess} from "@/lib/access";
import {prisma} from "@/lib/prisma";
import {reportRange, summary} from "@/lib/report";
import Sidebar from "../Sidebar";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string;end?:string;branch?:string}>}) {
  const user=await pageAccess((await searchParams).branch);
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kuala_Lumpur"}).format(new Date());
  const params = await searchParams;
  const date = params.date || today;
  const end = params.end || date;
  const from = reportRange(date), to = reportRange(end);
  if (!from || !to || date>end) redirect("/reports");
  const rows = await prisma.auditLog.findMany({
    where:{branch:user.branch,createdAt:{gte:from.gte,lt:to.lt},action:{in:["ADDED","UPDATED"]},
      detail:{path:["creditEmail"],string_contains:"@"}},
    select:{id:true,departureId:true,detail:true},orderBy:{id:"asc"}
  });
  // Most recent correction wins per local day and salesperson.
  const daily=await prisma.$queryRaw<Daily[]>`
    SELECT DISTINCT ON (lower("actorEmail"), detail->>'day')
      lower("actorEmail") AS email, detail->>'day' AS day,
      (detail->>'leads')::int AS leads, (detail->>'calls')::int AS calls
    FROM "AuditLog"
    WHERE branch=${user.branch} AND action='DAILY_LEADS' AND detail->>'day' BETWEEN ${date} AND ${end}
    ORDER BY lower("actorEmail"), detail->>'day', id DESC
  `;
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
  return <div className="crm"><Sidebar scope={user} email={user.email} report/>
    <Report branch={user.branch} home={user.home} daily={daily} owner={user.email.toLowerCase()} today={today} key={date+end} date={date} end={end} data={result}/>
  </div>;
}
