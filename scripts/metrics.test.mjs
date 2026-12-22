import {salesMetrics} from "../src/lib/metrics.ts";
import test from "node:test";
import assert from "node:assert/strict";
const row={te:20,ae:10,tb:4,ab:1,tf:2,af:3};
test("overall and category figures use the visible trips",()=>{
  assert.deepEqual(salesMetrics([row],"All"),{target:26,achieved:14,balance:12,watch:0,percent:54});
  assert.equal(salesMetrics([row],"E").watch,0);
  assert.equal(salesMetrics([row],"B").watch,1);
  assert.equal(salesMetrics([row],"FIT").percent,150);
});
test("zero target and empty results have no percentage",()=>{
  assert.equal(salesMetrics([],"All").percent,null);
  assert.equal(salesMetrics([{...row,te:0}],"E").percent,null);
});
