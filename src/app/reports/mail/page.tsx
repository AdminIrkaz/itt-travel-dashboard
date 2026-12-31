import {redirect} from "next/navigation";
import {getUser} from "@/lib/auth";
import {canManageReports} from "@/lib/import-access";
import {prisma} from "@/lib/prisma";
import Sidebar from "../../Sidebar";
import "../report.css";

export const dynamic="force-dynamic";
type Activity={email?:string;day:string;type?:string;at?:string;files?:number;providerId?:string;submissionId?:number|null};
const labels:Record<string,string>={received:"Reply received",delivery_delayed:"Delivery delayed",accepted:"Accepted by Resend"};

async function replyText(id:string){
  const key=process.env.RESEND_RECEIVE_API_KEY;
  if(!key||!/^[-a-zA-Z0-9_]+$/.test(id))return "Reply content is unavailable. Check Resend Receiving.";
  try{
    const res=await fetch("https://api.resend.com/emails/receiving/"+id,{
      cache:"no-store",headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(5000)
    });
    if(res.ok){
      const mail=await res.json();
      if(typeof mail.text==="string"&&mail.text.trim())return mail.text.slice(0,12000);
    }
  }catch{/* Provider unavailable */}
  return "Plain text unavailable. Check Resend Receiving.";
}

export default async function MailActivity({searchParams}:{searchParams:Promise<{reply?:string}>}){
  const user=await getUser();
  if(!user)redirect("/login");
  if(!canManageReports(user.email))redirect("/reports");
  const {reply}=await searchParams;
  const rows=await prisma.auditLog.findMany({where:{action:{in:["REPORT_ACCEPTED","REPORT_MAIL_EVENT"]}},
    orderBy:{id:"desc"},take:100,select:{id:true,createdAt:true,detail:true}});
  const activity=rows.map(row=>({...row,detail:row.detail as Activity}));
  const selected=activity.find(row=>String(row.id)===reply&&row.detail.type==="received");
  const body=selected?.detail.providerId?await replyText(selected.detail.providerId):null;
  return <div className="crm"><Sidebar email={user.email} report/>
    <main className="salesReport">
      <header><div><h1 className="reportHeading">Email activity</h1>
        <p>Daily Sales Reports · Latest 100 events · Malaysia time</p></div>
        <a href="/reports">Back to Sales Report</a></header>
      {body&&<article><h2>Reply from {selected?.detail.email}</h2>
        <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{body}</div>
        <a href="/reports/mail">Close reply</a></article>}
      <article>
        {!activity.length&&<p>No daily email activity yet. Staging does not send scheduled emails.</p>}
        {activity.map(({id,createdAt,detail:d})=>{
          const type=d.type??"accepted";
          return <div className="tripLine" key={id} style={{flexWrap:"wrap",overflowWrap:"anywhere"}}>
            <div><strong>{d.email??"Manager"}</strong>
              <small>{d.day} · {d.submissionId===null?"Missing report reminder":"Sales Report"}</small></div>
            <div><strong>{labels[type]??type.charAt(0).toUpperCase()+type.slice(1)}</strong>
              <small>{new Date(d.at??createdAt).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur"})}</small>
              {type==="received"&&<a href={"/reports/mail?reply="+id}>Read reply · {d.files??0} attachments</a>}</div>
          </div>
        })}
      </article>
    </main></div>;
}
