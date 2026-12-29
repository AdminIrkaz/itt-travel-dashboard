import assert from "node:assert/strict";
import test from "node:test";
import { parseBody } from "../src/lib/departures.ts";

const trip = { departure: "2028-03-01", status: "DUMMY" };

test("reject a return before departure", () => {
  assert.throws(() => parseBody({ ...trip, ret: "2028-02-29" }), {
    message: "Return date cannot be before departure.",
  });
});

test("allow same-day and later returns", () => {
  for (const ret of [trip.departure, "2028-03-02"]) {
    assert.equal(parseBody({ ...trip, ret }).returnDate?.toISOString(), ret + "T00:00:00.000Z");
  }
});

test("allow blank and omitted returns", () => {
  assert.equal(parseBody({ ...trip, ret: "" }).returnDate, null);
  assert.equal(parseBody(trip).returnDate, null);
});
