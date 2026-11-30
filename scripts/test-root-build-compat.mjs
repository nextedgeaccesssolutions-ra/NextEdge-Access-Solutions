import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const tsconfig = JSON.parse(readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8"));
const githubConnector = readFileSync(new URL("../client/src/pages/GitHubConnector.tsx", import.meta.url), "utf8");
const calendar = readFileSync(new URL("../client/src/components/ui/calendar.tsx", import.meta.url), "utf8");
const chart = readFileSync(new URL("../client/src/components/ui/chart.tsx", import.meta.url), "utf8");
const resizable = readFileSync(new URL("../client/src/components/ui/resizable.tsx", import.meta.url), "utf8");
const showcase = readFileSync(new URL("../client/src/pages/ComponentShowcase.tsx", import.meta.url), "utf8");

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

test("UI wrappers match the installed DayPicker, Recharts and resizable-panels APIs", () => {
  assert.match(calendar, /month_grid:\s*"w-full border-collapse"/);
  assert.doesNotMatch(calendar, /^\s*table:\s*"w-full border-collapse"/m);

  assert.match(chart, /RechartsPrimitive\.TooltipContentProps/);
  assert.match(chart, /RechartsPrimitive\.LegendPayload/);
  assert.match(chart, /RechartsPrimitive\.VerticalAlignmentType/);
  assert.match(chart, /key=\{key\}/);
  assert.doesNotMatch(chart, /Pick<RechartsPrimitive\.LegendProps,\s*"payload"/);

  assert.match(resizable, /ResizablePrimitive\.Group/);
  assert.match(resizable, /orientation=\{direction\}/);
  assert.match(resizable, /ResizablePrimitive\.Panel/);
  assert.match(resizable, /ResizablePrimitive\.Separator/);
  assert.doesNotMatch(resizable, /ResizablePrimitive\.(PanelGroup|PanelResizeHandle)/);

  assert.equal((showcase.match(/defaultSize="50%"/g) || []).length, 2);
});
