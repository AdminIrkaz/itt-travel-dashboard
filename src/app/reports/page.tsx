import {loadReport} from "./load";
import {directory,malaysiaDay} from "@/lib/assignments";
import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {reportRange} from "@/lib/report";
import Sidebar from "../Sidebar";
import Report from "./Report";
import "./report.css";

export const dynamic = "force-dynamic";

export default async function Reports({searchParams}:{searchParams:Promise<{date?:string;end?:string}>}) {
  const today=malaysiaDay();
  if(process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import"){
    return <Report demo daily={[]} owner="demo@example.test" staff={{}} importer="" today={today} date={today} end={today}
      data={{entries:[],missing:[],incomplete:0,total:0}}/>;
  }
  const user = await getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const date = params.date || today;
  const end = params.end || date;
  if(!reportRange(date)||!reportRange(end)||date>end)redirect("/reports");
  const {daily,importer,result}=await loadReport(date,end);
  const allowed=process.env.LEADS_IMPORTERS?.toLowerCase().split(",").map(s=>s.trim()).includes(user.email.toLowerCase());
  let staff=null;
  if(allowed)try{staff=Object.fromEntries(directory(process.env.LEADS_STAFF_MAP||"{}"))}catch{staff=null}
  return <div className="crm"><Sidebar email={user.email} report/>
    <Report staff={staff} importer={importer} daily={daily} owner={user.email.toLowerCase()} today={today} key={date+end} date={date} end={end} data={result}/>
  </div>;
}
