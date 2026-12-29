import assert from "node:assert/strict";
import test from "node:test";
import {parseSeasonTrip} from "../src/lib/departures.ts";
import {samples,seedOnce} from "./staging-2027.mjs";

test("2026 and 2027 departures, including a trip returning in 2028",()=>{
 for(const departure of ["2025-12-31","2026-02-29","2027-02-29","2028-01-01"])assert.throws(()=>parseSeasonTrip({departure}));
 assert.equal(parseSeasonTrip({departure:"2027-12-31",ret:"2028-01-11"}).returnDate.getUTCFullYear(),2028);
 for(const departure of ["2026-01-01","2026-12-31","2027-01-01"])assert.ok(parseSeasonTrip({departure}));
});
test("one labelled dummy per month with valid passenger counts",()=>{
 const rows=samples();
 assert.equal(new Set(rows.map(r=>r.departureDate.getUTCMonth())).size,12);
 assert.ok(rows.every(r=>r.status==="DUMMY"&&r.departureDate.getUTCFullYear()===2027&&r.returnDate>r.departureDate&&r.achievedE<=r.targetE&&r.achievedB<=r.targetB));
});
test("staging deployment does not duplicate samples or recreate removed trips",async()=>{
 let marker=false,created=0;
 const tx={$queryRaw:async()=>[],auditLog:{findFirst:async()=>marker,create:async()=>{marker=true}},
 departure:{createMany:async({data})=>({count:created+=data.length}),count:async()=>created}};
 await seedOnce(tx);created--;await seedOnce(tx);assert.equal(created,11);
});

import {readFileSync} from "node:fs";
import {departureWindow} from "../src/lib/departures.ts";
test("both original seasons are inside the active departure query",()=>{
 const rows=JSON.parse(readFileSync(new URL("../prisma/seed-data.json",import.meta.url),"utf8"));
 const visible=rows.filter(row=>new Date(row.departureDate)>=departureWindow.gte&&new Date(row.departureDate)<departureWindow.lt);
 assert.equal(visible.length,46);
 assert.equal(visible.filter(row=>row.departureDate.startsWith("2026-")).length,29);
 assert.equal(visible.filter(row=>row.departureDate.startsWith("2027-")).length,17);
});
