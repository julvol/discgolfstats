// Emails the players whose weekly streak is still running but who have no ranked match yet
// this week, and the players who played last week only (a match this week starts a streak). Started by .github/workflows/streak-reminder.yml; setup: see the README.
// The streaks come from the code of the website (scripts.js), so both always agree.
//
// The log of the workflow is public: never print names or addresses here.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { loadStatsTable } from "../tests/helpers.mjs";

const SITE_URL = "https://julvol.github.io/discgolfstats/";
const ACTIONS_URL = "https://github.com/julvol/discgolfstats/actions";
const DAY = 24 * 60 * 60 * 1000;
// GitHub switches off scheduled workflows after 60 days without a commit. Warning from
// day 45 on means at least two weekly warnings before that.
const WARN_AFTER_DAYS = 45;
const DISABLED_AFTER_DAYS = 60;

// the players who still have to play this week: [{ name, weeks }] (weeks 1: played only
// last week, a match this week starts a streak)
export function getOpenStreaks(table, now = new Date()) {
  return table
    .getWeeklyStreaks(now)
    .filter(({ running }) => running && !running.playedThisWeek)
    .map(({ name, running }) => ({ name, weeks: running.value }));
}

// "Name: address" per line (the name as in the Google Sheet) -> Map name -> address
export function parseAddresses(text) {
  const addresses = new Map();
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const parts = line.match(/^\s*(.+?)\s*:\s*([^\s:<>,"]+@[^\s:<>,"]+)\s*$/);
    // without the line itself: the log is public
    if (!parts) throw new Error(`REMINDER_EMAILS: line ${i + 1} is not "Name: address"`);
    addresses.set(parts[1], parts[2]);
  });
  return addresses;
}

const weeksText = (weeks) => `${weeks} ${weeks === 1 ? "Woche" : "Wochen"}`;

const FOOTER = `${SITE_URL}#rekorde

Falls du diese Woche schon gespielt hast, ist die Partie nur noch nicht eingetragen. Dann kannst du diese E-Mail ignorieren.

Du möchtest keine Erinnerungen mehr? Antworte einfach auf diese E-Mail.
`;

export function getReminder({ name, weeks }) {
  if (weeks === 1)
    return {
      subject: "Starte diese Woche eine neue Wochen-Serie!",
      text: `Hallo ${name},

du hast letzte Woche Disc Golf gespielt, aber diese Woche noch nicht. Wenn du bis Sonntag wieder spielst, startest du eine neue Wochen-Serie!

${FOOTER}`,
    };
  return {
    subject: `Deine Wochen-Serie (${weeks} Wochen) läuft am Sonntag ab!`,
    text: `Hallo ${name},

du hast ${weeks} Wochen in Folge Disc Golf gespielt, aber diese Woche noch nicht. Spiele bis Sonntag eine Partie, sonst endet deine Serie!

${FOOTER}`,
  };
}

// the warning for the owner before GitHub switches off the schedule, or null
export function getInactivityWarning(lastCommit, now = new Date()) {
  const days = Math.floor((now - lastCommit) / DAY);
  if (days < WARN_AFTER_DAYS) return null;
  return {
    subject: "discgolfstats: GitHub schaltet die Erinnerungen bald ab",
    text: `Der letzte Commit in discgolfstats ist ${days} Tage her. Nach ${DISABLED_AFTER_DAYS} Tagen ohne Aktivität schaltet GitHub geplante Workflows ab: die Erinnerungen an die Wochen-Serie und die täglichen Tests.

Ein beliebiger Commit (mit Push) verhindert das. Schon abgeschaltete Workflows lassen sich hier wieder einschalten ("Enable workflow"):
${ACTIONS_URL}
`,
  };
}

// what a run by hand sends to the owner instead of the reminders
export function getPreview(open, addresses, knownNames) {
  const list = (lines) => lines.map((line) => `- ${line}`).join("\n") || "- niemand";
  const unknown = [...addresses.keys()].filter((name) => !knownNames.includes(name));
  // one example of each kind of reminder
  const example = getReminder(open.find(({ weeks }) => weeks > 1) ?? { name: "Anna", weeks: 5 });
  const startExample = getReminder(
    open.find(({ weeks }) => weeks === 1) ?? { name: "Anna", weeks: 1 },
  );
  return {
    subject: "discgolfstats: Test der Serien-Erinnerung",
    text: `Der E-Mail-Versand funktioniert. Die Spieler haben bei diesem Test nichts bekommen.

Serie läuft (oder nur letzte Woche gespielt), aber diese Woche noch keine Partie:
${list(open.map(({ name, weeks }) => `${name} (${weeksText(weeks)})${addresses.has(name) ? "" : ": keine Adresse hinterlegt"}`))}
${unknown.length ? `\nNamen in REMINDER_EMAILS, die es im Google Sheet nicht gibt (Tippfehler?):\n${list(unknown)}\n` : ""}
So sieht die Erinnerung aus:

Betreff: ${example.subject}

${example.text}
Und so, wer nur letzte Woche gespielt hat:

Betreff: ${startExample.subject}

${startExample.text}`,
  };
}

export function buildMail({ from, to, subject, text }) {
  const base64 = (value) => Buffer.from(value, "utf8").toString("base64");
  // a header line may have 76 characters at most: split the subject, not inside a letter
  const words = [...subject].reduce(
    (chunks, letter) => {
      if (Buffer.byteLength(chunks.at(-1) + letter) > 39) chunks.push("");
      chunks[chunks.length - 1] += letter;
      return chunks;
    },
    [""],
  );
  return [
    `From: discgolfstats <${from}>`,
    `To: <${to}>`,
    `Subject: ${words.map((word) => `=?UTF-8?B?${base64(word)}?=`).join("\r\n ")}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    ...base64(text).match(/.{1,76}/g),
    "",
  ].join("\r\n");
}

// sends with curl (installed on GitHub's machines), so no package is needed
function sendMail(to, { subject, text }) {
  const { MAIL_USER: from, MAIL_PASSWORD: password } = process.env;
  const server = process.env.MAIL_SERVER || "smtps://smtp.gmail.com:465";
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "reminder-"));
  const file = path.join(folder, "mail.txt");
  const quote = (value) => `"${value.replace(/[\\"]/g, "\\$&")}"`;
  try {
    fs.writeFileSync(file, buildMail({ from, to, subject, text }));
    // the options go through stdin, so the password is not in the list of processes
    execFileSync("curl", ["--silent", "--show-error", "--config", "-"], {
      input: [
        // the path is the name curl greets the server with
        `url = ${quote(`${server}/localhost`)}`,
        "ssl-reqd",
        "max-time = 60",
        `user = ${quote(`${from}:${password}`)}`,
        `mail-from = ${quote(from)}`,
        `mail-rcpt = ${quote(to)}`,
        `upload-file = ${quote(file)}`,
      ].join("\n"),
      stdio: ["pipe", "ignore", "inherit"],
    });
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
}

async function main() {
  const { MAIL_USER, MAIL_PASSWORD, REMINDER_EMAILS, GITHUB_EVENT_NAME } = process.env;
  const secrets = [MAIL_USER, MAIL_PASSWORD, REMINDER_EMAILS];
  // not set up, e.g. in a fork: nothing to do
  if (!secrets.some(Boolean)) return console.log("No secrets set: nothing is sent.");
  if (!secrets.every(Boolean))
    throw new Error("MAIL_USER, MAIL_PASSWORD and REMINDER_EMAILS are all needed.");

  let failed = 0;
  const trySending = (to, mail) => {
    try {
      sendMail(to, mail);
      return true;
    } catch {
      failed++; // the others still get theirs; curl has printed the reason
      return false;
    }
  };

  // first, so it is sent even if the Google Sheet can't be loaded
  const lastCommit = new Date(
    execFileSync("git", ["log", "-1", "--format=%cI"], { encoding: "utf8" }).trim(),
  );
  const warning = getInactivityWarning(lastCommit);
  if (warning && trySending(MAIL_USER, warning)) console.log("Inactivity warning sent.");

  const addresses = parseAddresses(REMINDER_EMAILS);
  const table = loadStatsTable();
  const response = await fetch(table.getURL(table.range));
  if (!response.ok) throw new Error(`Google Sheet: HTTP ${response.status}`);
  table.readMatches(JSON.parse((await response.text()).substr(47).slice(0, -2)));
  const open = getOpenStreaks(table);

  if (GITHUB_EVENT_NAME === "schedule") {
    const withAddress = open.filter(({ name }) => addresses.has(name));
    const sent = withAddress.filter((streak) =>
      trySending(addresses.get(streak.name), getReminder(streak)),
    ).length;
    console.log(
      `Open streaks: ${open.length}, reminders sent: ${sent}, without an address: ${open.length - withAddress.length}`,
    );
  } else if (trySending(MAIL_USER, getPreview(open, addresses, Object.keys(table.players)))) {
    console.log("Started by hand: only a test email to MAIL_USER was sent.");
  }
  // a failed run makes GitHub send an email
  if (failed) throw new Error(`${failed} email(s) could not be sent.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
