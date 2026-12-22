import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {reportRange, summary} from "@/lib/report";
import Sidebar from "../Sidebar";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string;end?:string}>}) {
  const user = await getUser();
  if (!user) redirect("/login");
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kuala_Lumpur"}).format(new Date());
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
  return <div className="crm"><Sidebar email={user.email} report/>
    <Report key={date+end} date={date} end={end} data={summary(rows)}/>
  </div>;
}
