// Checks the email reminder for the weekly streak with made-up matches; sends nothing.
import fs from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadStatsTable } from "./helpers.mjs";
import {
  buildMail,
  getInactivityWarning,
  getOpenStreaks,
  getPreview,
  getReminder,
  parseAddresses,
} from "../reminder/streak-reminder.mjs";

const plain = (value) => JSON.parse(JSON.stringify(value));

// rows as in the Google Sheet: one hole, par 3
const cells = (...values) => ({ c: values.map((v) => (v === null ? null : { v })) });
const match = (time, names, comment) => [
  ...["Par", ...names].map((name) => cells(name, "Park", "Main", time, time, 3, 0, null, 3)),
  ...(comment ? [cells(comment, null, null, null)] : []),
];

test("only players with a running streak (or only last week) and no ranked match this week", () => {
  const table = loadStatsTable();
  table.readMatches({
    table: {
      rows: [
        ...match("2026-02-24 1800", ["Anna"]),
        ...match("2026-03-03 1800", ["Anna", "Ben", "Dana"]),
        ...match("2026-03-10 1800", ["Anna", "Ben", "Cleo"]),
        ...match("2026-03-17 1800", ["Ben"]), // this week
        ...match("2026-03-18 1800", ["Anna"], "Unranked: Sturm"), // does not count
      ],
    },
  });
  // Ben played, Dana's streak is over; Cleo played only last week: can start a streak
  assert.deepEqual(plain(getOpenStreaks(table, new Date(2026, 2, 20, 0, 7))), [
    { name: "Anna", weeks: 3 },
    { name: "Cleo", weeks: 1 },
  ]);
  // the week after, Anna's streak is over, Ben's is open, Cleo's chance is gone
  assert.deepEqual(plain(getOpenStreaks(table, new Date(2026, 2, 27, 0, 7))), [
    { name: "Ben", weeks: 3 },
  ]);
});

test("addresses: one per line, an error does not show the line", () => {
  assert.deepEqual(
    [...parseAddresses("player.: a@example.org\r\n\n Ben B. : b@example.org \n")],
    [
      ["player.", "a@example.org"],
      ["Ben B.", "b@example.org"],
    ],
  );
  assert.throws(
    () => parseAddresses("Anna: a@example.org\nSecretName b@example.org"),
    (error) => /line 2/.test(error.message) && !/SecretName|example/.test(error.message),
  );
});

test("the mail keeps umlauts and names the streak", () => {
  const { subject, text } = getReminder({ name: "Jürgen", weeks: 5 });
  const mail = buildMail({ from: "f@example.org", to: "t@example.org", subject, text });
  const [head, body] = mail.split("\r\n\r\n");
  assert.ok(head.split("\r\n").every((line) => line.length <= 76));
  const decoded = [...head.matchAll(/=\?UTF-8\?B\?(.*?)\?=/g)]
    .map(([, word]) => Buffer.from(word, "base64").toString("utf8"))
    .join("");
  assert.equal(decoded, "Deine Wochen-Serie (5 Wochen) läuft am Sonntag ab!");
  assert.match(Buffer.from(body, "base64").toString("utf8"), /^Hallo Jürgen,/);
});

test("the test email lists missing addresses and unknown names", () => {
  const { text } = getPreview(
    [{ name: "Anna", weeks: 3 }],
    new Map([["Bne", "b@example.org"]]),
    ["Anna", "Ben"],
  );
  assert.match(text, /- Anna \(3 Wochen\): keine Adresse/);
  assert.match(text, /Tippfehler\?\):\n- Bne/);
});

test("warning from 45 days without a commit on", () => {
  const last = new Date("2026-01-01T12:00:00Z");
  assert.equal(getInactivityWarning(last, new Date("2026-02-14T12:00:00Z")), null);
  assert.match(getInactivityWarning(last, new Date("2026-02-15T12:00:00Z")).text, /45 Tage/);
});

test("who played only last week gets a mail about starting a new streak", () => {
  const { subject, text } = getReminder({ name: "Anna", weeks: 1 });
  assert.equal(subject, "Starte diese Woche eine neue Wochen-Serie!");
  assert.match(text, /letzte Woche Disc Golf gespielt, aber diese Woche noch nicht/);
  assert.match(text, /startest du eine neue Wochen-Serie/);
  assert.doesNotMatch(text, /endet/);
  // the test email shows both kinds and "1 Woche"
  const preview = getPreview([{ name: "Anna", weeks: 1 }], new Map([["Anna", "a@example.org"]]), [
    "Anna",
  ]).text;
  assert.match(preview, /- Anna \(1 Woche\)\n/);
  assert.match(preview, /Deine Wochen-Serie \(5 Wochen\)/);
  assert.match(preview, /Starte diese Woche eine neue Wochen-Serie!/);
});

// the local copy of the secret (reminder/REMINDER_EMAILS.txt, ignored by git; see README):
// if it is there, it has to be in the right format before it is pasted into GitHub
const LOCAL_LIST = new URL("../reminder/REMINDER_EMAILS.txt", import.meta.url);
test(
  "the local email list, if there is one, can be read",
  { skip: !fs.existsSync(LOCAL_LIST) && "no reminder/REMINDER_EMAILS.txt" },
  () => {
    // the error names only the line, never its content
    const addresses = parseAddresses(fs.readFileSync(LOCAL_LIST, "utf8"));
    assert.ok(addresses.size > 0, "reminder/REMINDER_EMAILS.txt is empty");
  },
);
