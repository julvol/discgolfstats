// discgolfstats420 uses the scripts and data of discgolfstats with its own index.html.
// These checks catch when the two pages drift apart (e.g. a new element in discgolfstats
// that scripts.js needs) or when a file the funky page loads is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

const original = read("discgolfstats/index.html");
const funky = read("discgolfstats420/index.html");

test("discgolfstats420 has every id of discgolfstats", () => {
  const funkyIds = ids(funky);
  const missing = [...ids(original)].filter((id) => !funkyIds.has(id));
  assert.deepEqual(missing, [], "add these elements to discgolfstats420/index.html");
});

test("discgolfstats420 loads the same Google Sheet", () => {
  const args = (html) => html.match(/new StatsTable\(([^)]*)\)/)?.[1].replace(/\s+/g, "");
  assert.equal(args(funky), args(original));
});

test("every local file discgolfstats420 refers to exists", () => {
  const dir = path.join(ROOT, "discgolfstats420");
  const local = [...funky.matchAll(/\s(?:src|href)="([^"#]+)"/g)]
    .map((m) => m[1])
    .filter((url) => !/^(https?:|mailto:)/.test(url));
  const manifest = JSON.parse(read("discgolfstats420/manifest.webmanifest"));
  local.push(...manifest.icons.map((icon) => icon.src));
  const missing = local.filter((url) => !fs.existsSync(path.join(dir, url)));
  assert.deepEqual(missing, []);
});
