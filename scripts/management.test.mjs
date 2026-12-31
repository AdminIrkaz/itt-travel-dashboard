import test from "node:test";
import assert from "node:assert/strict";
import {isManager,reportName,sampleReport} from "../src/lib/management.ts";

test("management requires an explicit email match",()=>{
  assert.equal(isManager("staff@example.test"),false);
  assert.equal(isManager("staff@example.test","otherstaff@example.test"),false);
  assert.equal(isManager("lead@example.test","a@example.test, LEAD@example.test "),true);
  assert.equal(reportName("employee@example.test",0),"Salesperson 1");
});
test("sample report reconciles totals across three departures",()=>{
  const {daily,result}=sampleReport("2026-12-22");
  assert.equal(daily.reduce((n,r)=>n+r.leads,0),64);
  assert.equal(result.total,11);
  assert.equal(new Set(result.entries.map(e=>e.departureId)).size,3);
});
test("sample registrations stay separate from imported lead totals",()=>{
  const {daily,result}=sampleReport("2026-12-22",[{email:"a@example.test",name:"A",leads:5}]);
  assert.equal(daily.length,1);
  assert.equal(daily[0].leads,5);
  assert.equal(result.entries.length,3);
  assert.equal(result.total,11);
});

import {personalReport} from "../src/lib/management.ts";
test("two staff reports isolate assignments, passenger totals and incomplete credits",()=>{
  const {daily,result}=sampleReport("2026-12-22");
  result.missing.push(daily[0].email);
  for(const [i,expected] of [[0,5],[1,2],[3,0]]){
    const r=personalReport(daily,result,daily[i].email.toUpperCase());
    assert.deepEqual(r.daily,[daily[i]]);
    assert.equal(r.result.total,expected);
    assert.equal(r.result.incomplete,i===0?1:0);
    assert.ok(r.result.entries.every(e=>e.email===daily[i].email));
  }
  const empty=personalReport(daily,result,"new@example.test");
  assert.equal(empty.daily.length+empty.result.entries.length+empty.result.incomplete,0);
});

import {fingerprint} from "../src/lib/submission.ts";
import {canManageReports} from "../src/lib/import-access.ts";
test("import permissions alone do not grant management",()=>{
 const env={LEADS_IMPORTERS:"staff@example.test",LEADS_MANAGERS:"manager@example.test"};
 assert.equal(canManageReports("STAFF@example.test",env),false);
 assert.equal(canManageReports("manager@example.test",env),true);
});
test("combined submissions distinguish changes and reject empty periods",()=>{
 const data=sampleReport("2027-01-04");
 const hash=()=>fingerprint("2027-01-04","2027-01-10",data);
 const original=hash();
 assert.ok(original);
 assert.equal(hash(),original);
 data.daily[2].leads++;
 assert.notEqual(hash(),original);
 data.daily=[];data.result.entries=[];
 assert.equal(hash(),"");
});
