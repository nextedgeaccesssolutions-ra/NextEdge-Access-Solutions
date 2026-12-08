// postgres v4 removed sql.array(); arrays are passed as-is and cast, e.g. ${ids}::bigint[].
// A leftover call is typed `never` and breaks the Next.js build, so guard against it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = ["app", "lib", "components"];

function* files(dir) {
  let entries;
  try { entries = readdirSync(dir); } catch { return; }
  for (const name of entries) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(ts|tsx|mjs|js)$/.test(name)) yield path;
  }
}

test("no source file calls the removed postgres sql.array()", () => {
  const offenders = [];
  for (const root of roots) {
    for (const path of files(root)) {
      if (/\bsql\.array\(/.test(readFileSync(path, "utf8"))) offenders.push(path);
    }
  }
  assert.deepEqual(offenders, []);
});
