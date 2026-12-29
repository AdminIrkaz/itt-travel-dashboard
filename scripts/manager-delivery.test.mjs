import test from "node:test";
import assert from "node:assert/strict";
import {cronAuthorized,enabled,deliveryKey,recipients,sendDaily} from "../src/lib/manager-delivery.ts";
import {canManageReports} from "../src/lib/import-access.ts";
import {emailAllowed} from "../src/lib/email-access.ts";
import {readFileSync} from "node:fs";

test("daily schedule is 18:00 Malaysia, protected and disabled on preview",()=>{
  const config=JSON.parse(readFileSync("vercel.json","utf8"));
  assert.deepEqual(config.crons,[{path:"/api/cron/manager-report",schedule:"0 10 * * *"}]);
  assert.equal(cronAuthorized("Bearer undefined",undefined),false);
  assert.equal(cronAuthorized("Bearer nope","test"),false);
  assert.ok(cronAuthorized("Bearer test","test"));
  assert.equal(enabled({VERCEL_ENV:"preview",LEADS_DAILY_ENABLED:"true"}),false);
  assert.equal(enabled({VERCEL_ENV:"production"}),false);
  assert.ok(enabled({VERCEL_ENV:"production",LEADS_DAILY_ENABLED:"true"}));
});

test("only managers with app access receive one copy each",()=>{
  const env={LEADS_MANAGERS:"a@test.com,B@test.com,c@other.com",ALLOWED_EMAIL_DOMAIN:"test.com",LEADS_IMPORTERS:"d@test.com"};
  const list=recipients(["A@test.com","a@test.com","B@test.com","c@other.com","d@test.com"],e=>emailAllowed(e,env)&&canManageReports(e,env));
  assert.deepEqual(list,["a@test.com","b@test.com"]);
});

test("retry uses one provider key per manager per day and private addressing",async()=>{
  const requests=[];
  const day="2027-01-04",to="a@test.com";
  const ok=await sendDaily(day,to,{subject:"sample",text:"dummy"},{from:"sales@test.com",key:"dummy"},async(_,opts)=>{
    requests.push(opts);
    return new Response(null,{status:requests.length===1?429:200});
  });
  assert.ok(ok);
  assert.equal(requests.length,2);
  assert.equal(requests[0].body,requests[1].body);
  assert.deepEqual(JSON.parse(requests[0].body).to,[to]);
  for(const r of requests)assert.equal(r.headers["Idempotency-Key"],deliveryKey(day,to));
  assert.notEqual(deliveryKey(day,to),deliveryKey("2027-01-05",to));
  assert.notEqual(deliveryKey(day,to),deliveryKey(day,"b@test.com"));
});

import {dailyMessage} from "../src/lib/manager-delivery.ts";
test("only submitted reports carry a PDF, with a secure link fallback",()=>{
  const args=["2027-01-04","https://example.test"];
  const missing=dailyMessage(...args,false,"unused");
  assert.match(missing.subject,/Missing/);
  assert.equal(missing.attachments,undefined);
  const submitted=dailyMessage(...args,true,"dummy");
  assert.equal(submitted.attachments[0].content,"dummy");
  assert.match(submitted.text,/view=submitted/);
  assert.equal(dailyMessage(...args,true).attachments,undefined);
});

import {reportInboxes,inboxMessage} from "../src/lib/manager-delivery.ts";
test("email-only recipients do not get CRM roles and invalid overrides never fall back",()=>{
 const env={ALLOWED_EMAILS:"lead@irkaztravel.com",LEADS_MANAGERS:"lead@irkaztravel.com"};
 const addresses=reportInboxes("office@irkaz.com, OFFICE@irkaz.com,finance@irkaztravel.com");
 assert.deepEqual(addresses,["office@irkaz.com","finance@irkaztravel.com"]);
 for(const email of addresses){
   assert.equal(canManageReports(email,env),false);
   assert.equal(emailAllowed(email,env),false);
 }
 assert.equal(reportInboxes(undefined),null);
 for(const value of ["","office@irkaz.com,","office@irkaz.com,other@example.com","test@irkaz.com.invalid"])assert.deepEqual(reportInboxes(value),[]);
});
test("distribution mode sends the PDF or an explicit exception",()=>{
 const args=["2027-01-04","https://example.test"];
 assert.equal(inboxMessage(...args,true,"pdf").attachments[0].content,"pdf");
 assert.match(inboxMessage(...args,true).subject,/unavailable/);
 assert.match(inboxMessage(...args,false).text,/Manager-only link/);
});

import {replyAddress} from "../src/lib/manager-delivery.ts";
test("outbound delivery retains the webhook ID without inbound configuration",async()=>{
  const reply=replyAddress("sample",{RESEND_WEBHOOK_SECRET:"example"});
  assert.equal(reply,undefined);
  let message;
  const receipt=await sendDaily("2027-01-04","office@example.test",
    inboxMessage("2027-01-04","https://example.test",true,"sample-pdf"),
    {from:"reports@example.test",key:"dummy",reply},async(_,opts)=>{
      message=JSON.parse(opts.body);
      return Response.json({id:"delivery-1"});
    });
  assert.equal("reply_to" in message,false);
  assert.equal(message.attachments[0].content,"sample-pdf");
  assert.deepEqual(receipt,{providerId:"delivery-1"});
});
