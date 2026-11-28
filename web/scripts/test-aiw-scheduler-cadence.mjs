import assert from "node:assert/strict";
import test from "node:test";
import { aiwNextRunAt } from "../lib/aiw-supabase.ts";

const start = new Date("2026-11-28T12:00:00.000Z");

test("every_5m schedules the next run five minutes later", () => {
  assert.equal(aiwNextRunAt("every_5m", start), "2026-11-28T12:05:00.000Z");
});

test("every_15m schedules the next run fifteen minutes later", () => {
  assert.equal(aiwNextRunAt("every_15m", start), "2026-11-28T12:15:00.000Z");
});

test("hourly schedules the next run one hour later", () => {
  assert.equal(aiwNextRunAt("hourly", start), "2026-11-28T13:00:00.000Z");
});

test("weekly schedules the next run seven days later", () => {
  assert.equal(aiwNextRunAt("weekly", start), "2026-12-05T12:00:00.000Z");
});

test("monthly schedules the next run one month later", () => {
  assert.equal(aiwNextRunAt("monthly", start), "2026-12-28T12:00:00.000Z");
});

test("daily and unknown cadences retain the safe daily fallback", () => {
  assert.equal(aiwNextRunAt("daily", start), "2026-11-29T12:00:00.000Z");
  assert.equal(aiwNextRunAt("unknown", start), "2026-11-29T12:00:00.000Z");
});

test("schedule calculation does not mutate the supplied start date", () => {
  aiwNextRunAt("every_5m", start);
  assert.equal(start.toISOString(), "2026-11-28T12:00:00.000Z");
});
