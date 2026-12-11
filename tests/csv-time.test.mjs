// The start and end times of the UDisc csv export (formatCsvTimeAsDate in scripts.js):
// older exports write "2026-11-14 1430" (local time), newer ones "2026-12-11 0846+0100".
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadStatsTable } from "./helpers.mjs";

const table = loadStatsTable();
const time = (text) => table.formatCsvTimeAsDate(text).getTime();

test("old format without time zone is read as local time", () => {
  assert.equal(time("2026-11-14 1430"), new Date(2026, 10, 14, 14, 30).getTime());
  assert.equal(time("2026-01-01 0905"), new Date(2026, 0, 1, 9, 5).getTime());
});

test("new format with UTC offset is read with that offset", () => {
  assert.equal(time("2026-12-11 0846+0100"), Date.UTC(2026, 11, 11, 7, 46));
  // summer time
  assert.equal(time("2026-07-04 1810+0200"), Date.UTC(2026, 6, 4, 16, 10));
  assert.equal(time("2026-07-04 1810-0430"), Date.UTC(2026, 6, 4, 22, 40));
});

test("duration of a match in the new format", () => {
  const start = table.formatCsvTimeAsDate("2026-12-11 0846+0100");
  const end = table.formatCsvTimeAsDate("2026-12-11 0927+0100");
  assert.equal((end - start) / 60000, 41);
});
