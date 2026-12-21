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
