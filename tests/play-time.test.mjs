// Checks the play time of a layout ("Spielzeit" in the course list) with made-up matches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadStatsTable } from "./helpers.mjs";

const plain = (value) => JSON.parse(JSON.stringify(value));

// players: name -> number of holes not played
const match = (start, minutes, players, { layout = "Main", unranked = false } = {}) => {
  const startTime = new Date(start);
  return {
    course: "Park",
    layout,
    unranked,
    startTime,
    endTime: new Date(startTime.getTime() + minutes * 60000),
    players: Object.fromEntries([
      ["Par", {}],
      ...Object.entries(players).map(([name, missing]) => [
        name,
        { howManyHolesNotPlayedInThisMatch: missing },
      ]),
    ]),
  };
};

test("play time: completed ranked rounds of the layout, grouped by the number of players", () => {
  const table = loadStatsTable();
  table.matches = {
    1: match("2026-11-05T10:00", 50, { Anna: 0, Ben: 0 }),
    2: match("2026-11-01T10:00", 41, { Anna: 0 }),
    3: match("2026-11-07T10:00", 55, { Anna: 0, Ben: 2 }), // one finished: counts
    4: match("2026-11-08T10:00", 30, { Anna: 2, Ben: 2 }), // broken off: doesn't count
    5: match("2026-11-09T10:00", 90, { Anna: 0 }, { unranked: true }),
    6: match("2026-11-10T10:00", 70, { Anna: 0 }, { layout: "Long" }),
    7: match("2026-11-11T10:00", 73, { Anna: 0, Ben: 0, Cleo: 0, Dan: 0 }),
    8: match("2026-11-12T10:00", 0, { Anna: 0 }), // no valid time
  };
  const rounds = table.getPlayTimeRounds("Park", "Main");
  assert.deepEqual(
    plain(rounds.map((r) => [r.players, r.minutes])),
    [
      [1, 41],
      [2, 50],
      [2, 55],
      [4, 73],
    ],
  );
  assert.deepEqual(
    plain(
      table
        .getPlayTimeByPlayers(rounds)
        .map((g) => [g.players, g.rounds.length, g.average]),
    ),
    [
      [1, 1, 41],
      [2, 2, 53], // 52.5 rounded
      [4, 1, 73],
    ],
  );
  // the overall average: every round once, (41 + 50 + 55 + 73) / 4 = 54.75
  assert.equal(table.getPlayTimeAverage(rounds), 55);
  assert.deepEqual(plain(table.getPlayTimeRounds("Park", "Nothing")), []);
});

test("play time: short minute labels", () => {
  const table = loadStatsTable();
  assert.equal(table.formatShortMinutes(54), "54min");
  assert.equal(table.formatShortMinutes(60), "1h");
  assert.equal(table.formatShortMinutes(73), "1h13min");
  assert.equal(table.formatShortMinutes(125), "2h05min");
});

test("play time: quartiles for the box plot", () => {
  const table = loadStatsTable();
  assert.deepEqual(plain(table.getQuartiles([60, 45, 50, 47, 55, 54, 45])), {
    min: 45,
    q1: 46, // between 45 and 47
    median: 50,
    q3: 54.5, // between 54 and 55
    max: 60,
  });
  assert.deepEqual(plain(table.getQuartiles([31, 30])), {
    min: 30,
    q1: 30.25,
    median: 30.5,
    q3: 30.75,
    max: 31,
  });
});

test("play time: a box plot only from 5 rounds at least 10 minutes apart", () => {
  const table = loadStatsTable();
  assert.equal(table.isPlayTimeBoxPlot([45, 47, 50, 54, 55]), true); // 10 apart
  assert.equal(table.isPlayTimeBoxPlot([45, 47, 50, 54]), false); // 4 rounds
  assert.equal(table.isPlayTimeBoxPlot([45, 47, 50, 54, 54]), false); // 9 apart
  assert.equal(table.isPlayTimeBoxPlot([41]), false);
});

test("play time: more labels on the time axis when there is room", () => {
  const table = loadStatsTable();
  // scale up to 1h30 in steps of 30min (label gap = step * width / 90)
  assert.equal(table.getPlayTimeTickStep(90, 30, 245), 30); // phone: 15min would be 41px apart
  assert.equal(table.getPlayTimeTickStep(90, 30, 300), 15); // 15min: 50px
  assert.equal(table.getPlayTimeTickStep(90, 30, 500), 10); // 10min: 56px
  assert.equal(table.getPlayTimeTickStep(90, 30, 900), 5); // 5min: 50px
  // up to 45min in steps of 15min: 10min doesn't divide it
  assert.equal(table.getPlayTimeTickStep(45, 15, 300), 15); // 5min: 33px, too close
  assert.equal(table.getPlayTimeTickStep(45, 15, 450), 5); // 5min: 50px
});
