import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {reportRange, summary} from "@/lib/report";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string}>}) {
  if (!await getUser()) redirect("/login");
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kuala_Lumpur"}).format(new Date());
  const date = (await searchParams).date || today;
  const createdAt = reportRange(date);
  if (!createdAt) redirect("/reports");
  const rows = await prisma.auditLog.findMany({
    where:{createdAt,action:{in:["ADDED","UPDATED"]}},
    select:{id:true,detail:true},orderBy:{id:"asc"}
  });
  return <Report key={date} date={date} data={summary(rows)}/>;
}
