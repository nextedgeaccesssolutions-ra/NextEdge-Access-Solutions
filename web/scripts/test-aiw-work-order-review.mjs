import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const adminRoute = readFileSync(new URL("../app/api/admin/ai-workforce/route.ts", import.meta.url), "utf8");
const elevenLabsRoute = readFileSync(new URL("../app/api/elevenlabs/workforce/mcp/route.ts", import.meta.url), "utf8");

function assertReviewOnlyWorkOrder(source, routeName) {
  assert.match(
    source,
    /status\s+text\s+not null\s+default\s+'needs_review'\s+check\s*\(status in \('needs_review','approved','rejected','completed'\)\)/i,
    routeName + " must keep needs_review as the database default and constrain valid states",
  );

  const inserts = [...source.matchAll(/sql\`insert into aiw_specialist_tasks[\s\S]*?\`/gi)].map((match) => match[0]);
  assert.equal(inserts.length, 1, routeName + " must have exactly one specialist work-order insert");
  assert.match(inserts[0], /\bstatus\b/i, routeName + " must explicitly set the work-order status");
  assert.match(inserts[0], /'needs_review'/i, routeName + " must persist new work orders as needs_review");
  assert.doesNotMatch(inserts[0], /'approved'|'completed'/i, routeName + " must not insert an already-approved or completed work order");
  assert.match(source, /status:\s*"needs_review"/, routeName + " response must expose the review state");
}

test("administrator specialist work orders persist as needs_review", () => {
  assertReviewOnlyWorkOrder(adminRoute, "administrator route");
});

test("ElevenLabs specialist requests persist as needs_review without authorizing execution", () => {
  assertReviewOnlyWorkOrder(elevenLabsRoute, "ElevenLabs route");
  assert.match(
    elevenLabsRoute,
    /request_neas_specialist_review[\s\S]*?description:\s*"[^"]*needs_review[^"]*does not approve, assign execution, change permissions, send external communications, or perform site work\."/i,
    "voice intake must retain its explicit review-only description",
  );
  assert.match(
    elevenLabsRoute,
    /No specialist execution or external action has been authorized\./i,
    "voice intake response must not imply execution or external-action approval",
  );
});
