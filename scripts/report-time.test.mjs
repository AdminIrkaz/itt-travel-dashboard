import test from "node:test";
import assert from "node:assert/strict";
import {validTime,clock,defaultTime,cutoffFor} from "../src/lib/report-time.ts";
import {dailyMessage,inboxMessage} from "../src/lib/manager-delivery.ts";

test("Malaysia time conversion includes early mornings on the prior UTC date",()=>{
  assert.equal(clock(defaultTime),"6:00 PM");
  assert.equal(clock("12:00"),"12:00 PM");
  assert.equal(clock("00:15"),"12:15 AM");
  assert.equal(cutoffFor("2027-01-01","00:15").toISOString(),"2026-12-31T16:15:00.000Z");
  assert.equal(cutoffFor("2027-01-01","19:30").toISOString(),"2027-01-01T11:30:00.000Z");
});

test("only supported daily cutoff slots can be saved",()=>{
  for(const value of ["00:15","12:00","18:30","23:45"])assert.equal(validTime(value),true);
  for(const value of ["00:00","6:00","18:01","25:00","17:45Z",null,{},0])assert.equal(validTime(value),false);
});

test("missing submissions use the active cutoff in both delivery modes",()=>{
  for(const message of [dailyMessage,inboxMessage]){
    const result=message("2027-01-01","https://test.example",false,undefined,"7:30 PM");
    assert.match(result.text,/7:30 PM Malaysia time/);
    assert.match(result.text,/reports\?date=2027-01-01/);
  }
});
