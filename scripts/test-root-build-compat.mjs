import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const tsconfig = JSON.parse(readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8"));
const githubConnector = readFileSync(new URL("../client/src/pages/GitHubConnector.tsx", import.meta.url), "utf8");

test("root TypeScript config keeps path aliases without the removed baseUrl option", () => {
  assert.equal("baseUrl" in tsconfig.compilerOptions, false);
  assert.deepEqual(tsconfig.compilerOptions.paths, {
    "@/*": ["./client/src/*"],
    "@shared/*": ["./shared/*"],
    "server/*": ["./server/*"],
  });
});

test("GitHub connector uses the supported Lucide branch icon", () => {
  assert.match(githubConnector, /import\s*\{[^}]*\bGitBranch\b[^}]*\}\s*from\s*["']lucide-react["']/s);
  assert.doesNotMatch(githubConnector, /\bGithub\b/);
});
