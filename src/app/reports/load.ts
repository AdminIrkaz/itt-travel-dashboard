import "server-only";
import {canManageReports} from "@/lib/import-access";
import {personalReport} from "@/lib/management";
import {Prisma} from "@prisma/client";
import {displayName} from "@/lib/profile";
import {prisma} from "@/lib/prisma";
import {reportRange, auditSales, unassigned} from "@/lib/report";
import {combine} from "@/lib/assignments";
export async function loadReport(date:string,end:string,owner?:string){
  const from = reportRange(date), to = reportRange(end);
  if (!from || !to || date>end) throw Error("Invalid date range");
  const rows = await prisma.auditLog.findMany({
    where:{createdAt:{gte:from.gte,lt:to.lt},action:{in:["ADDED","UPDATED"]},
      OR:[{detail:{path:["pax"],gt:0}},{detail:{path:["creditEmail"],string_contains:"@"}},
        {action:"UPDATED",detail:{path:["message"],string_contains:"Achieved "}}]},
    select:{id:true,actorEmail:true,action:true,departureId:true,detail:true},orderBy:{id:"asc"}
  });
  const events=await prisma.$queryRaw<{action:string;actorEmail:string;detail:unknown}[]>`
    SELECT action,"actorEmail",detail FROM "AuditLog"
    WHERE action IN ('DAILY_LEADS','LEADS_IMPORT')
      AND detail->>'day' BETWEEN ${date} AND ${end} ORDER BY id ASC
  `;
  const totals=combine(events);
  const labels:Record<string,string>={};
  const sales=auditSales(rows,canManageReports);
  const {daily,result}=owner?personalReport(totals,sales,owner):{daily:totals,result:sales};
  const emails=[...new Set([...result.entries.map(e=>e.email),...result.missing,...daily.map(r=>r.email)])];
  if(emails.length){
    // Limit the lookup to credited addresses. Never send account metadata to the browser.
    const names=await prisma.$queryRaw<{email:string;name:string|null}[]>`
      SELECT lower(email) AS email, raw_user_meta_data->>'crm_display_name' AS name
      FROM auth.users WHERE lower(email) IN (${Prisma.join(emails)}) AND deleted_at IS NULL
    `;
    const byEmail=new Map(names.map(row=>[row.email,displayName(row.name)]));
    for(const email of emails)labels[email]=byEmail.get(email)||email.split("@")[0].replace(/[._-]/g," ");
    for(const entry of result.entries){
      entry.name=byEmail.get(entry.email)||entry.name;
      labels[entry.email]=entry.name;
    }
  }
  if(emails.includes(unassigned))labels[unassigned]="Unassigned salesperson";
  return {daily,labels,result};
}
