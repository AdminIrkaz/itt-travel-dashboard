import {test} from "node:test";
import assert from "node:assert/strict";
import {saveError} from "../src/lib/save-error.ts";

test("report connection, schema and conflict failures safely", () => {
  assert.match(saveError({errorCode:"P1001"}).error,/unreachable/);
  assert.match(saveError({code:"P2021"}).error,/table missing/);
  assert.equal(saveError({code:"P2025"}).status,409);
  assert.doesNotMatch(saveError({message:"private",code:"private"}).error,/private/);
});

import {databaseUrl} from "../src/lib/database-url.ts";

test("normalize pasted dotenv values and preserve encoded credentials", () => {
  const url = "postgresql://postgres:abc%23%40@example.test:6543/postgres?pgbouncer=true";
  assert.equal(databaseUrl(url), url);
  assert.equal(databaseUrl(' DATABASE_URL="' + url + '"\n'), url);
  assert.equal(databaseUrl(" 'postgres://example.test/test' "), "postgres://example.test/test");
  assert.equal(databaseUrl(undefined), undefined);
  assert.equal(databaseUrl("https://example.test"), "https://example.test");
});
