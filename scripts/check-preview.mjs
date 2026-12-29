import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { parseBody } from "../src/lib/departures.ts";

async function checkDates() {
  const db = new PrismaClient();
  try {
    const api = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
    const pg = new URL(process.env.DATABASE_URL);
    const ref = api.hostname.split(".")[0];
    assert.ok(api.hostname === ref + ".supabase.co" &&
      (pg.hostname === "db." + ref + ".supabase.co" ||
       (pg.hostname.endsWith(".pooler.supabase.com") && pg.username.endsWith("." + ref))));
    const trip = { departure: "2028-03-01", status: "DUMMY" };
    assert.throws(() => parseBody({ ...trip, ret: "2028-02-29" }), /before departure/);
    for (const ret of [trip.departure, ""]) {
      const row = parseBody({ ...trip, ret });
      const [result] = await db.$queryRaw`
        SELECT to_char(${row.departureDate}::date, 'YYYY-MM-DD') AS dep,
               to_char(${row.returnDate}::date, 'YYYY-MM-DD') AS ret`;
      assert.deepEqual(result, { dep: trip.departure, ret: ret || null });
    }
  } finally {
    await db.$disconnect();
  }
}

if (process.env.VERCEL_ENV !== "preview") {
  throw new Error("Run this check in Vercel Preview only.");
}
try {
  await checkDates();
} catch (error) {
  console.error("Preview database or return-date check failed.", error.code || error.name);
  process.exitCode = 1;
}
