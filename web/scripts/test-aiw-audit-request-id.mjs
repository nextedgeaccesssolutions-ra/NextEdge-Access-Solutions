import assert from "node:assert/strict";
import test, { after } from "node:test";

const originalFetch = globalThis.fetch;
const originalSecret = process.env.SUPABASE_SECRET_KEY;
const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
let capturedBody;

process.env.SUPABASE_SECRET_KEY = "unit-test-only";
globalThis.fetch = async (_url, init) => {
  capturedBody = JSON.parse(String(init?.body ?? "{}"));
  return new Response(null, { status: 201 });
};

const { aiwAudit } = await import("../lib/aiw-supabase.ts");

after(() => {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
  else process.env.SUPABASE_SECRET_KEY = originalSecret;
  if (originalServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
});

test("AI Workforce audit events persist a generated request ID", async () => {
  capturedBody = undefined;
  await aiwAudit("system", "test", "audit.test", "test_resource", "resource-1", "success", { fixture: true });
  assert.match(capturedBody?.request_id ?? "", /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.deepEqual(capturedBody.details, { fixture: true });
});

test("AI Workforce audit events preserve a supplied request ID", async () => {
  await aiwAudit("system", "test", "audit.test", "test_resource", "resource-2", "success", {}, "req-neas-regression-123");
  assert.equal(capturedBody.request_id, "req-neas-regression-123");
});
