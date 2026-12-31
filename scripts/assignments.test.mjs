import test from "node:test";
import assert from "node:assert/strict";
import {scan,combine,directory,prepareImport,malaysiaDay} from "../src/lib/assignments.ts";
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
 assert.throws(()=>prepareImport([{name:"Sam",leads:1}],map));
 assert.deepEqual(prepareImport([{name:"ali",leads:2},{name:"a b",leads:1}],map).items,[{email:"a@example.test",leads:3}]);
});
test("assignment credit belongs to recipients and old call records are ignored",()=>{
 const day="2026-12-22";
 const rows=combine([{actorEmail:"manager",action:"LEADS_IMPORT",detail:{day,items:[{email:"a",leads:22},{email:"b",leads:21}]}},
   {actorEmail:"manager",action:"DAILY_CALLS",detail:{day,calls:4}}]);
 assert.equal(rows.length,2);
 assert.equal(dailyTotal(rows,"").leads,"43");
});
test("day changes at midnight Malaysia time",()=>{
 assert.equal(malaysiaDay(new Date("2026-12-22T15:59:59Z")),"2026-12-22");
 assert.equal(malaysiaDay(new Date("2026-12-22T16:00:00Z")),"2026-12-23");
});
import {canImport,stagingTarget} from "../src/lib/import-access.ts";
test("staging access is distinct from production and other previews",()=>{
 const env={VERCEL_ENV:"preview",VERCEL_TARGET_ENV:"staging",VERCEL_GIT_COMMIT_REF:"staging"};
 assert.ok(stagingTarget(env));
 assert.equal(canImport("other@example.test",env),false);
 assert.equal(stagingTarget({...env,VERCEL_ENV:"production"}),false);
 assert.equal(stagingTarget({...env,VERCEL_GIT_COMMIT_REF:"feature/example"}),false);
 assert.ok(canImport("Agent@example.test",{LEADS_IMPORTERS:"agent@example.test"}));
});
test("unlinked staging recipients are counted without crediting a staff login",()=>{
 const counts=[{name:"A",leads:3},{name:"B",leads:7}];
 const map=new Map([["a","staff@example.test"]]);
 assert.throws(()=>prepareImport(counts,map));
 assert.deepEqual(prepareImport(counts,map,true).items,[{email:"staff@example.test",leads:3},{email:"unlinked: b",leads:7}]);
});
test("Ops exclusions are explicit, grouped by recipient and kept out of report totals",()=>{
 const staff=directory('{"Ali":"a@example.test","Sam":"manager@example.test"}');
 const csv=[header,",,,,Ops,Ali,x,y",",,,,,Bo,x,y",",,,,,BO,x,y",",,,,,Sam,x,y",",,,,,Ali,x,y"].join("\n");
 const {counts}=scan(csv);
 assert.throws(()=>prepareImport(counts,staff));
 const reviewed=counts.map(row=>({...row,ops:row.name==="Bo"}));
 for(const staging of [false,true]){
   const detail={...prepareImport(reviewed,staff,staging),day:"2026-12-31"};
   assert.equal(detail.excludedOps,2);
   assert.deepEqual(detail.items,[{email:"a@example.test",leads:2},{email:"manager@example.test",leads:1}]);
   const daily=combine([{actorEmail:"uploader",action:"LEADS_IMPORT",detail}]);
   assert.equal(dailyTotal(daily,"").leads,"3");
 }
});
test("Ops cannot hide mapped salespeople, bypass a missing sales mapping or lock an empty day",()=>{
 const map=directory('{"Sam":"sam@example.test"}');
 const sales={name:"Sam",leads:2},ops={name:"Bo",leads:3,ops:true};
 assert.throws(()=>prepareImport([sales,ops,{name:"Other",leads:1}],map),/mappings/);
 for(const staging of [true,false]){
   assert.throws(()=>prepareImport([ops],map,staging),/No sales/);
   assert.throws(()=>prepareImport([sales,{name:" SAM ",leads:1,ops:true}],map,staging),/Mapped sales/);
   assert.throws(()=>prepareImport([sales,{...ops,leads:-1}],map,staging),/Invalid lead/);
 }
});
