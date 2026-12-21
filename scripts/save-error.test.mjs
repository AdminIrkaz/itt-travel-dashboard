import {test} from "node:test";
import assert from "node:assert/strict";
import {saveError} from "../src/lib/save-error.ts";

test("report connection, schema and conflict failures safely", () => {
  assert.match(saveError({errorCode:"P1001"}).error,/unreachable/);
  assert.match(saveError({code:"P2021"}).error,/table missing/);
  assert.equal(saveError({code:"P2025"}).status,409);
  assert.doesNotMatch(saveError({message:"private",code:"private"}).error,/private/);
});
