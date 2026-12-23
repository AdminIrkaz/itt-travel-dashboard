import test from "node:test";
import assert from "node:assert/strict";
import {scan,combine,directory,match,malaysiaDay} from "../src/lib/assignments.ts";
import {dailyTotal} from "../src/lib/daily.ts";
const header="Timestamp,Conversation ID,Contact ID,Contact Name,Previous Assignee,Assigned To,Source,Assigned By";
test("count assignment rows, including repeated contacts, from column F only",()=>{
 const sample='\ufeff'+header+'\r\n"Monday, 2",1,2,"A, B",Sam,Ali,x,y\r\n,,2,"A\nB",, ALI ,x,y\r\n,,,,Ali,,x,y';
 assert.deepEqual(scan(sample),{counts:[{name:"Ali",leads:2}],skipped:1});
 assert.throws(()=>scan(header.replace("Assigned To","Owner")+'\n,,,,,Ali,x,y'));
 assert.throws(()=>scan(header+'\n,,,"unfinished'));
});
test("unknown names cannot be credited and aliases map to one account",()=>{
 const map=directory('{"Ali":"A@example.test","A B":"a@example.test"}');
 assert.throws(()=>match([{name:"Sam",leads:1}],map));
 assert.deepEqual(match([{name:"ali",leads:2},{name:"a b",leads:1}],map),[{email:"a@example.test",leads:3}]);
});
test("importer does not receive credit, missing calls differ from zero",()=>{
 const day="2026-12-22";
 const csv={actorEmail:"manager",action:"LEADS_IMPORT",detail:{day,items:[{email:"a",leads:22},{email:"b",leads:21}]}};
 const call={actorEmail:"a",action:"DAILY_CALLS",detail:{day,calls:0}};
 for(const rows of [[call,csv],[csv,call]]){
  assert.deepEqual(dailyTotal(combine(rows),"a"),{leads:"22",calls:"0"});
  assert.deepEqual(dailyTotal(combine(rows),"b"),{leads:"21",calls:"—"});
  assert.equal(combine(rows).length,2);
 }
});
test("day changes at midnight Malaysia time",()=>{
 assert.equal(malaysiaDay(new Date("2026-12-22T15:59:59Z")),"2026-12-22");
 assert.equal(malaysiaDay(new Date("2026-12-22T16:00:00Z")),"2026-12-23");
});
