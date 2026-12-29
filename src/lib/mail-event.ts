import {Webhook} from "svix";

const events=new Set(["sent","delivered","delivery_delayed","bounced","failed","complained","opened","clicked","received","suppressed"]);
export function verifyEvent(raw:string,headers:Headers,secret:string){
  const eventId=headers.get("svix-id")||"";
  new Webhook(secret).verify(raw,{
    "svix-id":eventId,"svix-timestamp":headers.get("svix-timestamp")||"",
    "svix-signature":headers.get("svix-signature")||""
  });
  const event=JSON.parse(raw) as {type:string;created_at:string;data:{email_id:string;to:string[];from:string;attachments?:unknown[]}};
  const type=event.type?.split(".")[1];
  const data=event.data;
  if(event.type!=="email."+type||!events.has(type)||!data?.email_id||!Array.isArray(data.to))return;
  const inbound=type==="received";
  const reply=data.to.find(addr=>/^reply\+[a-f0-9]{40}@inbound\.irkaztravel\.com$/i.test(addr))?.toLowerCase();
  if(inbound&&!reply)return;
  const from=data.from?.match(/<([^<>]+)>$/)?.[1]??data.from;
  return {eventId,type,at:event.created_at,providerId:data.email_id,reply,
    address:(inbound?from:data.to[0])?.trim().toLowerCase(),files:data.attachments?.length??0};
}
