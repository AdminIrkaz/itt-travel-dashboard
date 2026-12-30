import test from "node:test";
import assert from "node:assert/strict";
import { creditFor, staffEmails } from "../src/lib/credit.ts";

const actor = "editor@example.test";
const staff = "agent@example.test";
const counts = { achievedE: 1, achievedB: 2, achievedFIT: 3 };
process.env.ACHIEVED_STAFF_EMAILS = "";
process.env.ALLOWED_EMAILS = [actor, staff].join(",");

test("new trip with achievements requires a roster email", () => {
  assert.throws(() => creditFor(counts, null, "", actor), /Select/);
  assert.throws(() => creditFor(counts, null, "other@example.test", actor), /Select/);
  assert.equal(creditFor(counts, null, staff, actor), staff);
});
test("any category increase requires credit even if another falls", () => {
  for (const field of Object.keys(counts)) {
    const next = { achievedE: 0, achievedB: 0, achievedFIT: 0, [field]: counts[field]+1 };
    assert.throws(() => creditFor(next, counts, undefined, actor), /Select/);
    assert.equal(creditFor(next, counts, staff, actor), staff);
  }
});
test("unchanged and decreased counts never add credit", () => {
  assert.equal(creditFor(counts, counts, staff, actor), null);
  assert.equal(creditFor({...counts, achievedFIT: 0}, counts, "", actor), null);
});
test("dedicated roster overrides login list", () => {
  process.env.ACHIEVED_STAFF_EMAILS = " AGENT@example.test,agent@example.test";
  assert.deepEqual(staffEmails(actor), [staff]);
});

test("a manager can record their own sale or cover an absent salesperson",()=>{
  process.env.ACHIEVED_STAFF_EMAILS=staff;
  assert.deepEqual(staffEmails(actor,true),[staff,actor]);
  for(const selection of [actor,undefined,""])assert.equal(creditFor(counts,null,selection,actor,true),actor);
  const next={...counts,achievedE:2};
  assert.equal(creditFor(next,counts,staff,actor,true),staff);
  assert.equal(creditFor(counts,counts,staff,actor,true),null);
  assert.throws(()=>creditFor(next,counts,"other@example.test",actor,true),/Select/);
  assert.throws(()=>creditFor(next,counts,actor,actor,false),/Select/);
});
