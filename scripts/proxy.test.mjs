import test from "node:test";
import assert from "node:assert/strict";
import { tsImport } from "tsx/esm/api";
import { NextRequest } from "next/server.js";

const { proxy } = await tsImport("../src/proxy.ts", import.meta.url);
const request = (path, method = "GET") => new NextRequest(`https://example.test${path}`, { method });

test("proxy preserves session gating, token-protected endpoints and preview restrictions", async (t) => {
  const keys = ["VERCEL_ENV", "VERCEL_GIT_COMMIT_REF", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const fetch = globalThis.fetch;
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    globalThis.fetch = fetch;
  });
  globalThis.fetch = () => { throw new Error("Proxy regression tests must not make external requests"); };
  process.env.VERCEL_ENV = "production";
  process.env.VERCEL_GIT_COMMIT_REF = "master";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-only-anon-key";

  const redirect = await proxy(request("/reports"));
  assert.equal(redirect.status, 307);
  assert.equal(redirect.headers.get("location"), "https://example.test/login");
  for (const path of ["/login", "/api/departures", "/irkaz-logo.png"]) {
    assert.equal((await proxy(request(path))).headers.get("x-middleware-next"), "1");
  }

  // These handlers enforce their own signatures/bearer tokens, without a browser session.
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  for (const path of ["/api/webhooks/resend", "/api/cron/manager-report", "/api/cron/manager-report-1530"]) {
    assert.equal((await proxy(request(path))).headers.get("x-middleware-next"), "1");
  }

  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_GIT_COMMIT_REF = "feature/leads-import";
  for (const path of ["/reports", "/irkaz-logo.png"]) {
    assert.equal((await proxy(request(path))).headers.get("x-middleware-next"), "1");
  }
  assert.equal((await proxy(request("/reports", "HEAD"))).headers.get("x-middleware-next"), "1");
  assert.equal((await proxy(request("/"))).headers.get("location"), "https://example.test/reports");
  assert.equal((await proxy(request("/api/departures"))).status, 404);
  assert.equal((await proxy(request("/reports", "POST"))).status, 404);
});
