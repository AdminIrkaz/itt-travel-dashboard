import test from "node:test";
import assert from "node:assert/strict";
import {emailAllowed} from "../src/lib/email-access.ts";
import {canImport,canManageReports} from "../src/lib/import-access.ts";
const env={ALLOWED_EMAIL_DOMAINS:"irkaztravel.com, IRKAZ.COM ",LEADS_MANAGERS:"m@irkaz.com,admin@irkaztravel.com",APPROVED_STAFF_EMAILS:"approved@irkaz.com",LEADS_IMPORTERS:"staff@irkaztravel.com"};
test("role and domain checks are independent",()=>{
 for(const email of ["M@irkaz.com","admin@irkaztravel.com"]){
   assert.ok(emailAllowed(email,env)&&canManageReports(email,env));
   assert.equal(canImport(email,env),false);
 }
 for(const email of ["approved@irkaz.com","staff@irkaztravel.com"]){
   assert.ok(emailAllowed(email,env));
   assert.equal(canManageReports(email,env),false);
 }
 for(const email of ["unlisted@irkaz.com","m@irkaz.com.evil","a@notify.irkaztravel.com","a@@irkaztravel.com","a@other.com"]){
   assert.equal(emailAllowed(email,env),false);
 }
});
test("retain exact restrictions and legacy configuration",()=>{
 assert.equal(emailAllowed("m@irkaz.com",{...env,ALLOWED_EMAILS:"a@irkaztravel.com"}),false);
 assert.equal(emailAllowed("m@irkaz.com",{ALLOWED_EMAIL_DOMAIN:"irkaz.com"}),true);
 assert.equal(emailAllowed("m@irkaz.com",{ALLOWED_EMAIL_DOMAIN:"irkaztravel.com"}),false);
 assert.equal(emailAllowed("m@irkaz.com",{ALLOWED_EMAIL_DOMAIN:"irkaztravel.com",ALLOWED_EMAILS:"m@irkaz.com"}),true);
});

import {Webhook} from "svix";
import {verifyEvent} from "../src/lib/mail-event.ts";
import {replyAddress} from "../src/lib/manager-delivery.ts";
const secret="whsec_"+Buffer.alloc(32,1).toString("base64");
const inbound={RESEND_WEBHOOK_SECRET:secret,LEADS_INBOUND_DOMAIN:"inbound.irkaztravel.com"};
test("daily reply aliases are opt-in and unique to the delivery",()=>{
 assert.equal(replyAddress("1",{}),undefined);
 assert.notEqual(replyAddress("1",inbound),replyAddress("2",inbound));
});
test("signed events match dedicated reply addresses or the outgoing provider ID",()=>{
 const alias=replyAddress("1",inbound);
 function signed(type,to){
   const now=new Date();
   const raw=JSON.stringify({type,created_at:now.toISOString(),data:{email_id:"mail1",from:"Manager <M@irkaz.com>",to:[to]}});
   const headers=new Headers({"svix-id":"evt1","svix-timestamp":String(Math.floor(+now/1000)),"svix-signature":new Webhook(secret).sign("evt1",now,raw)});
   assert.throws(()=>verifyEvent(raw+" ",headers,secret));
   return verifyEvent(raw,headers,secret);
 }
 assert.equal(signed("email.received",alias).address,"m@irkaz.com");
 assert.equal(signed("email.received","other@irkaztravel.com"),undefined);
 assert.equal(signed("email.delivered","m@irkaz.com").providerId,"mail1");
});
