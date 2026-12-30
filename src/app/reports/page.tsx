import {clock} from "@/lib/report-time";
import {timeForDay} from "@/lib/report-schedule";
import {enabled} from "@/lib/manager-delivery";
import {fingerprint,type Snapshot} from "@/lib/submission";
import {canManageReports,canImport,stagingTarget} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import {loadReport} from "./load";
import {directory,malaysiaDay} from "@/lib/assignments";
import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {reportRange} from "@/lib/report";
import Sidebar from "../Sidebar";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string;end?:string;view?:string}>}) {
  const today=malaysiaDay();
  const params=await searchParams;
  const log=params.view==="log";
  if(process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import"){
    return <div className="crm"><Sidebar email="" report demo/><Report demo log={log} manager labels={{}} daily={[]} owner="demo@example.test" staff={{}} importer="" today={today} date={today} end={today}
      data={{entries:[],missing:[],incomplete:0,total:0}}/></div>;
  }
  const user = await getUser();
  if (!user) redirect("/login");

  const manager=canManageReports(user.email);
  const date = params.date || today;
  const end = params.end || date;
  if(!reportRange(date)||!reportRange(end)||date>end)redirect("/reports");
  if(!log){
    const saved=manager?await prisma.auditLog.findFirst({
      where:{action:"REPORT_SUBMITTED",detail:{path:["period"],equals:date+"_"+end}},orderBy:{id:"desc"},
      select:{createdAt:true,detail:true}
    }):null;
    const previous=saved?.detail as {hash:string;snapshot:Snapshot}|undefined;
    const viewing=!!previous&&params.view==="submitted";
    const snapshot=viewing?previous.snapshot:await loadReport(date,end,manager?undefined:user.email);
    const {daily,result,labels}=snapshot;
    const hash=manager&&end<=today?fingerprint(date,end,snapshot):"";
    const submission=manager?{scheduled:enabled(process.env)&&date===today&&end===today?clock(await timeForDay(today)):undefined,hash,viewing,submitted:previous?.hash===hash,
      savedAt:saved?.createdAt.toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur"})}:undefined;
    return <div className="crm"><Sidebar email={user.email} report/>
      <Report submission={submission} delivery={process.env.LEADS_REPORT_RECIPIENTS===undefined&&!!(process.env.LEADS_MANAGER_EMAIL&&process.env.RESEND_API_KEY&&process.env.LEADS_FROM_EMAIL)&&process.env.VERCEL_ENV==="production"} manager={manager} log={false} staff={null} labels={labels} importer="" daily={daily} owner={user.email.toLowerCase()} today={today} key={date+end} date={date} end={end} data={result}/>
    </div>;
  }
  const latest=await prisma.auditLog.findFirst({where:{action:"LEADS_IMPORT",detail:{path:["day"],equals:today}},select:{actorEmail:true,detail:true}});
  const items=(latest?.detail as {items?:{email:string;leads:number}[]}|null)?.items??[];
  const allowed=canImport(user.email);
  let staff=null;
  if(allowed)try{staff=Object.fromEntries(directory(process.env.LEADS_STAFF_MAP||"{}"))}catch{staff=null}
  return <div className="crm"><Sidebar email={user.email} report/>
    <Report unlinked={stagingTarget()} log manager={manager} labels={{}} staff={staff} importer={latest?.actorEmail||""}
      daily={items.filter(r=>allowed||r.email===user.email.toLowerCase()).map(r=>({...r,day:today}))}
      owner={user.email.toLowerCase()} today={today} date={today} end={today} data={{entries:[],missing:[],incomplete:0,total:0}}/>
  </div>;
}
