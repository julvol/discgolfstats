// Checks the played time of a player ("Gespielte Zeit") with made-up matches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadStatsTable } from "./helpers.mjs";

const plain = (value) => JSON.parse(JSON.stringify(value));

const match = (start, minutes, names, unranked = false) => {
  const startTime = new Date(start);
  return {
    unranked,
    startTime,
    endTime: new Date(startTime.getTime() + minutes * 60000),
    players: Object.fromEntries(["Par", ...names].map((n) => [n, {}])),
  };
};

test("played time: ranked matches summed in total and per month, empty months included", () => {
  const table = loadStatsTable();
  table.matches = {
    1: match("2026-11-05T10:00", 50, ["Anna", "Ben"]),
    2: match("2026-09-14T18:30", 45, ["Anna"]),
    3: match("2026-11-20T09:00", 65, ["Anna"]),
    4: match("2026-10-01T12:00", 90, ["Anna"], true), // unranked: doesn't count
    5: match("2026-12-01T12:00", 40, ["Ben"]), // without Anna
    6: match("2026-12-24T12:00", 30, ["Anna"]), // after `now`: still counts, ends the months there
  };
  const now = new Date("2026-12-07T12:00");
  const anna = table.getPlayedTime("Anna", now);
  assert.equal(anna.totalMinutes, 190);
  assert.deepEqual(plain(anna.months), [
    { year: 2026, month: 8, minutes: 45, matches: 1 },
    { year: 2026, month: 9, minutes: 0, matches: 0 },
    { year: 2026, month: 10, minutes: 115, matches: 2 },
    { year: 2026, month: 11, minutes: 30, matches: 1 },
  ]);

  // up to the month of `now`, even if the last match was earlier
  const ben = table.getPlayedTime("Ben", new Date("2027-01-03T12:00"));
  assert.equal(ben.totalMinutes, 90);
  assert.deepEqual(plain(ben.months.map((m) => [m.year, m.month, m.minutes])), [
    [2026, 10, 50],
    [2026, 11, 40],
    [2027, 0, 0],
  ]);

  assert.deepEqual(plain(table.getPlayedTime("Nobody", now)), {
    totalMinutes: 0,
    months: [],
  });
});

test("played time: matches with missing or broken times are skipped", () => {
  const table = loadStatsTable();
  table.matches = {
    1: match("2026-11-05T10:00", 50, ["Anna"]),
    2: match("2026-11-06T10:00", -10, ["Anna"]), // ends before it starts
    3: { ...match("2026-11-07T10:00", 0, ["Anna"]), endTime: new Date("x") },
  };
  const anna = table.getPlayedTime("Anna", new Date("2026-11-30T12:00"));
  assert.equal(anna.totalMinutes, 50);
  assert.deepEqual(plain(anna.months), [
    { year: 2026, month: 10, minutes: 50, matches: 1 },
  ]);
});

test("minutes formatted like a match's duration", () => {
  const table = loadStatsTable();
  assert.equal(table.formatMinutes(0), "0h00min");
  assert.equal(table.formatMinutes(125), "2h05min");
  assert.equal(table.formatMinutes(1234), "20h34min");
});
