import test from "node:test";
import assert from "node:assert/strict";
import {sale,summary,reportRange} from "../src/lib/report.ts";
const counts = (achievedE,achievedB=0)=>({achievedE,achievedB,achievedFIT:0});
test("count new pax once, ignoring decreases and unchanged counts",()=>{
  assert.equal(sale(counts(23),counts(20),null).pax,3);
  assert.equal(sale(counts(23),counts(23),null).pax,0);
  assert.equal(sale(counts(19,2),counts(20),null).pax,2);
});
test("credit salesperson and flag legacy records",()=>{
  const creditEmail="arif.azhari@example.test";
  const result=summary([{id:1,detail:{creditEmail,...sale(counts(3),undefined,"Triple")}},
    {id:2,detail:{creditEmail}},{id:3,detail:{}}]);
  assert.equal(result.total,3);
  assert.equal(result.entries[0].name,"Arif Azhari");
  assert.equal(result.entries[0].room,"Triple");
  assert.equal(result.incomplete,1);
});
test("Malaysia midnight boundaries",()=>{
  const range=reportRange("2026-12-19");
  assert.equal(range.gte.toISOString(),"2026-12-18T16:00:00.000Z");
  assert.equal(range.lt.toISOString(),"2026-12-19T16:00:00.000Z");
  assert.equal(reportRange("2026-02-30"),null);
});

test("combine nonconsecutive credits by staff and trip ID while keeping same-day departures distinct",()=>{
  const row=(id,departureId,creditEmail,pax,roomType="Double")=>({id,departureId,
    detail:{creditEmail,pax,roomType,departure:"2027-06-16",pkg:"Premium"}});
  const a="ali@example.test",b="sarah@example.test";
  const result=summary([row(1,8,a,2),row(2,8,b,4),row(3,9,a,3),row(4,8,a.toUpperCase(),1,"Triple")]);
  assert.equal(result.total,10);
  assert.equal(result.entries.length,3);
  assert.deepEqual(result.entries.map(e=>e.email),[a,a,b]);
  const combined=result.entries.find(e=>e.departureId===8&&e.email===a);
  assert.equal(combined.pax,3);
  assert.equal(combined.room,"Mixed rooms");
});

import {auditSales,unassigned} from "../src/lib/report.ts";
import {personalReport} from "../src/lib/management.ts";
test("older audit increases appear in combined totals without giving editor sales credit",()=>{
 const editor="manager@example.test",creditEmail="staff@example.test";
 const update=(id,detail,action="UPDATED")=>({id,actorEmail:editor,action,departureId:7,detail:{departure:"2027-02-08",pkg:"Premium",...detail}});
 const result=auditSales([
   update(1,{message:"Achieved E: 12 → 15; Achieved B: 2 → 1"}),
   update(2,{message:"Achieved E: 15 → 14"}),
   update(3,{message:"Target E: 12 → 25"}),
   update(4,{creditEmail,pax:2,message:"Achieved E: 14 → 16"}),
   update(5,{creditEmail,message:"Achieved FIT: 1 → 2 · Achieved credit: "+creditEmail}),
   update(6,{message:"Achieved E: 1 → 11"},"REMOVED"),
   update(7,{message:"Package: old → name; Achieved E: 0 → 20"}),
 ]);
 assert.equal(result.total,6);
 assert.equal(result.entries.find(x=>x.email===unassigned).pax,3);
 assert.equal(personalReport([],result,editor).result.total,0);
 assert.equal(personalReport([],result,creditEmail).result.total,3);
});
