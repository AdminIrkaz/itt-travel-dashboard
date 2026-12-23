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
test("sample deposits stay separate from imported lead totals",()=>{
  const {daily,result}=sampleReport("2026-12-22",[{email:"a@example.test",name:"A",leads:5}]);
  assert.equal(daily.length,1);
  assert.equal(daily[0].leads,5);
  assert.equal(result.entries.length,3);
  assert.equal(result.total,11);
});
