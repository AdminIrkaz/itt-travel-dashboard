import test from "node:test";
import assert from "node:assert/strict";
import {paginate,printDensity} from "../src/lib/print-pages.ts";
import {profileData,displayName} from "../src/lib/profile.ts";

test("keep a staff heading with the first sale and repeat it on later pages",()=>{
  const staff=group=>({heading:true,group,label:group,value:"12 pax",detail:""});
  const trips=(group,n)=>Array.from({length:n},(_,i)=>({group,label:String(i),detail:"",value:"1 pax"}));
  const rows=[staff("A"),...trips("A",12),staff("B"),...trips("B",31)];
  const pages=paginate(rows,474);
  assert.equal(pages[1][0].group,"B");
  assert.equal(pages[2][0].value,"Continued");
  assert.ok(pages.every(p=>p.length<=14 && p[0].heading && !p.at(-1).heading));
  assert.deepEqual(pages.flat().filter(r=>!r.heading),rows.filter(r=>!r.heading));
});
test("dashboard page limits and empty results",()=>{
  assert.deepEqual(paginate([],632),[[]]);
  assert.deepEqual(paginate(Array(25).fill({}),632).map(p=>p.length),[12,12,1]);
});
test("insert the print density once and preserve image bytes",()=>{
  const png=new Uint8Array(45);
  png.set([73,68,65,84],37);
  const result=printDensity(png);
  assert.equal(new DataView(result.buffer).getUint32(41),11811);
  assert.deepEqual(printDensity(result),result);
  assert.deepEqual(result.slice(54),png.slice(33));
});
test("profile accepts only display details, never a target account or role",()=>{
  const f=new FormData();
  f.set("email","other@example.test"); f.set("role","admin");
  f.set("name","  Arif  Azhari ");f.set("phone","+60 123456789");
  assert.deepEqual(profileData(f),{crm_display_name:"Arif Azhari",crm_phone:"+60 123456789"});
  f.set("name"," ");assert.equal(profileData(f),null);
  assert.equal(displayName("a".repeat(71)),"");
});

import {dailyCounts,dailyTotal} from "../src/lib/daily.ts";
test("daily figures support zero, staff and range totals without counting missing data as zero",()=>{
  const form=new FormData();
  form.set("leads","12");form.set("calls","0");
  assert.deepEqual(dailyCounts(form),{leads:12,calls:0});
  form.set("calls","-2");assert.equal(dailyCounts(form),null);
  const rows=[{email:"a",leads:12,calls:0},{email:"a",leads:1,calls:2},{email:"b",leads:7,calls:8}];
  assert.deepEqual(dailyTotal(rows,"a"),{leads:"13",calls:"2"});
  assert.deepEqual(dailyTotal(rows,""),{leads:"20",calls:"10"});
  assert.equal(dailyTotal(rows,"c").calls,"—");
});
