import assert from "node:assert/strict";
import test from "node:test";
import {codes,resolveScope} from "../src/lib/branches.ts";
import {creditFor} from "../src/lib/credit.ts";

test("staff and managers cannot switch branches with a forged branch header",()=>{
  for(const role of ["STAFF","MANAGER"])for(const branch of codes){
    const member={role,branch};
    assert.equal(resolveScope(member,null).branch,branch);
    for(const candidate of codes)assert.equal(!!resolveScope(member,candidate),candidate===branch);
  }
});
test("unassigned accounts, invalid roles and unknown branches fail closed",()=>{
  assert.equal(resolveScope(null,"BGS"),null);
  assert.equal(resolveScope({branch:"BGS",role:"admin"},"BGS"),null);
  for(const invalid of ["ALL","__proto__","",["BGS"],"unknown"])
    assert.equal(resolveScope({branch:"BGS",role:"HQ"},invalid),null);
});
test("HQ may view each branch without changing home branch",()=>{
  for(const branch of codes)
    assert.deepEqual(resolveScope({branch:"BGS",role:"HQ"},branch),{branch,role:"HQ",home:"BGS"});
});
test("manager attribution is restricted to the scoped roster",()=>{
  const sale={achievedE:2,achievedB:0,achievedFIT:0};
  const actor="manager@example.test", email="staff@example.test";
  assert.equal(creditFor(sale,null,email,actor,[email]),email);
  assert.throws(()=>creditFor(sale,null,email,actor,[actor]),/staff email/);
});
