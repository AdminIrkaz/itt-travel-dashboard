import {isManager} from "@/lib/management";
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
    return <Report demo log={log} manager labels={{}} daily={[]} owner="demo@example.test" staff={{}} importer="" today={today} date={today} end={today}
      data={{entries:[],missing:[],incomplete:0,total:0}}/>;
  }
  const user = await getUser();
  if (!user) redirect("/login");

  const manager=isManager(user.email,process.env.LEADS_MANAGERS);
  const date = params.date || today;
  const end = params.end || date;
  if(!reportRange(date)||!reportRange(end)||date>end)redirect("/reports");
  if(manager&&!log){
    const {daily,result,labels}=await loadReport(date,end);
    return <div className="crm"><Sidebar email={user.email} report/>
      <Report manager log={false} staff={null} labels={labels} importer="" daily={daily} owner="" today={today} key={date+end} date={date} end={end} data={result}/>
    </div>;
  }
  const latest=await prisma.auditLog.findFirst({where:{action:"LEADS_IMPORT",detail:{path:["day"],equals:today}},select:{actorEmail:true,detail:true}});
  const items=(latest?.detail as {items?:{email:string;leads:number}[]}|null)?.items??[];
  const allowed=process.env.LEADS_IMPORTERS?.toLowerCase().split(",").map(s=>s.trim()).includes(user.email.toLowerCase());
  let staff=null;
  if(allowed)try{staff=Object.fromEntries(directory(process.env.LEADS_STAFF_MAP||"{}"))}catch{staff=null}
  return <div className="crm"><Sidebar email={user.email} report/>
    <Report log manager={manager} labels={{}} staff={staff} importer={latest?.actorEmail||""}
      daily={items.filter(r=>allowed||r.email===user.email.toLowerCase()).map(r=>({...r,day:today}))}
      owner={user.email.toLowerCase()} today={today} date={today} end={today} data={{entries:[],missing:[],incomplete:0,total:0}}/>
  </div>;
}
