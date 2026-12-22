import test from "node:test";
import assert from "node:assert/strict";
import {apply,totals,hour} from "../src/lib/seats.ts";
const t={capacity:4,entries:[]};
const book={type:"Book",branch:"BGS",agent:"A",pax:4};
const held=apply(t,book,0);
test("last seats lock across branches and release at exactly 72 hours",()=>{
 assert.throws(()=>apply(held,{...book,branch:"JHB"},72*hour-1));
 assert.equal(apply(held,{...book,branch:"AOR"},72*hour).entries.length,2);
 assert.throws(()=>apply(held,{type:"Deposit",id:1},72*hour));
});
test("only deposits count and cancellations release",()=>{
 const c=apply(held,{type:"Deposit",id:1},hour);
 assert.equal(totals(held,0).confirmed,0);
 assert.equal(totals(c,99*hour).confirmed,4);
 assert.equal(totals(c,99*hour,"AOR").confirmed,0);
 assert.equal(totals(apply(c,{type:"Cancel",id:1},hour),hour).available,4);
});
test("FIT only adds dedicated seats after rate and acceptance",()=>{
 const f=apply(held,{...book,type:"FIT"},0);
 assert.throws(()=>apply(f,{type:"Accept",id:2},0));
 const q=apply(f,{type:"Quote",id:2,rate:8500},0);
 assert.equal(totals(q,0).capacity,4);
 const a=apply(q,{type:"Accept",id:2},hour);
 assert.equal(totals(a,hour).capacity,8);
 assert.equal(totals(a,hour).available,0);
 assert.equal(totals(a,73*hour).capacity,4);
});
