import {createHash,createHmac,timingSafeEqual} from "node:crypto";

export function cronAuthorized(header:string|null,secret:string|undefined){
  if(!secret||!header)return false;
  const expected=Buffer.from("Bearer "+secret);
  const actual=Buffer.from(header);
  return expected.length===actual.length&&timingSafeEqual(expected,actual);
}

export function enabled(env:NodeJS.ProcessEnv){
  return env.VERCEL_ENV==="production"&&env.LEADS_DAILY_ENABLED==="true";
}

export function recipients(accounts:string[],allowed:(email:string)=>boolean){
  const normalized=accounts.map(email=>email.trim().toLowerCase());
  return [...new Set(normalized.filter(email=>/^[^\s,;@<>]+@[^\s,;@<>]+\.[^\s,;@<>]+$/.test(email)&&allowed(email)))].sort();
}

// Explicit distribution is independent of CRM membership. Invalid lists fail closed.
export function reportInboxes(raw:string|undefined){
  if(raw===undefined)return null;
  const addresses=raw.split(",").map(value=>value.trim().toLowerCase());
  if(addresses.some(address=>!/^([a-z0-9_+-]+\.)*[a-z0-9_+-]+@irkaz(travel)?\.com$/.test(address)))return [];
  return [...new Set(addresses)];
}

export function inboxMessage(day:string,origin:string,submitted:boolean,content?:string):DailyMessage{
  if(!submitted)return {
    subject:"Missing Leads Report · "+day,
    text:"No combined report was submitted by 6 PM Malaysia time. Please follow up with the lead manager.\nManager-only link to forward: "+origin+"/reports?date="+day
  };
  if(!content)return {
    subject:"Leads Report PDF unavailable · "+day,
    text:"The report was submitted, but the PDF is unavailable. Please request a copy from the lead manager."
  };
  return {
    subject:"Irkaz Leads Report · "+day,
    text:"Please find the combined daily Leads Report attached for "+day+".",
    attachments:[{filename:"Irkaz-Leads-"+day+".pdf",content}]
  };
}

export function deliveryKey(day:string,email:string){
  return "daily-"+day+"-"+createHash("sha256").update(email).digest("hex");
}

export function replyAddress(id:string,env:NodeJS.ProcessEnv=process.env){
  if(env.LEADS_INBOUND_DOMAIN!=="inbound.irkaztravel.com"||!env.RESEND_WEBHOOK_SECRET)return;
  const token=createHmac("sha256",env.RESEND_WEBHOOK_SECRET).update(id).digest("hex").slice(0,40);
  return "reply+"+token+"@"+env.LEADS_INBOUND_DOMAIN;
}

export type DailyMessage={subject:string;text:string;attachments?:{filename:string;content:string}[]};

// Reuse the exact request body and provider key after a timeout or rate limit.
export async function sendDaily(day:string,to:string,message:DailyMessage,config:{from:string;key:string;reply?:string},request=fetch){
  const body=JSON.stringify({...message,reply_to:config.reply,from:config.from,to:[to]});
  for(let attempt=0;attempt<3;attempt++){
    if(attempt)await new Promise(resolve=>setTimeout(resolve,1000*attempt));
    try{
      const res=await request("https://api.resend.com/emails",{
        method:"POST",body,signal:AbortSignal.timeout(6000),
        headers:{Authorization:"Bearer "+config.key,"Content-Type":"application/json","Idempotency-Key":deliveryKey(day,to)}
      });
      if(res.ok){
        const receipt=await res.json().catch(()=>null);
        return {providerId:typeof receipt?.id==="string"?receipt.id:null};
      }
      if(res.status<500&&res.status!==429&&res.status!==408)return false;
    }catch{/* A timeout may mean the provider already accepted this key. */}
  }
  return false;
}

export function dailyMessage(day:string,origin:string,submitted:boolean,content?:string):DailyMessage{
  const link=origin+"/reports?date="+day+"&end="+day+(submitted?"&view=submitted":"");
  if(!submitted)return {
    subject:"Missing Leads Report · "+day,
    text:"No combined report was submitted by 6 PM Malaysia time. Please follow up with the importer.\n"+link
  };
  return {
    subject:"Irkaz Leads Report · "+day,
    text:"Combined report submitted by 6 PM Malaysia time. Sign in to review the report.\n"+link,
    ...(content?{attachments:[{filename:"Irkaz-Leads-"+day+".pdf",content}]}:{})
  };
}
