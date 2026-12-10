import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCalendarFile,
  escapeIcsText,
  foldIcsLine,
  formatIcsDateTime
} from "../src/lib/calendar.js";

const reference = new Date("2026-11-15T09:00:00Z");

const email = {
  id: "finance-budget-01",
  subject: "Budget forecast; numbers due Friday, before 5pm",
  from: { name: "Priya Raman", email: "priya.raman@northstar.example" },
  deadline: {
    date: new Date("2026-11-20T17:00:00Z"),
    label: "Friday 20 November at 5pm"
  },
  actions: ["Upload the revised forecast to the finance drive"]
};

test("builds a valid one-event calendar with UTC timestamps", () => {
  const file = buildCalendarFile(email, { now: reference });
  assert.ok(file, "expected a calendar file");

  const lines = file.content.split("\r\n");
  assert.equal(lines[0], "BEGIN:VCALENDAR");
  assert.equal(lines[1], "VERSION:2.0");
  assert.ok(lines.includes("DTSTART:20261120T170000Z"));
  assert.ok(lines.includes("DTEND:20261120T173000Z"));
  assert.ok(lines.includes("DTSTAMP:20261115T090000Z"));
  assert.ok(lines.includes("UID:mailmate-finance-budget-01@mailmate.local"));
  assert.ok(lines.includes("BEGIN:VALARM"));
  assert.ok(lines.includes("TRIGGER:-PT30M"));
  assert.equal(lines.at(-2), "END:VCALENDAR");
  assert.equal(lines.at(-1), "");
});

test("escapes commas, semicolons and newlines in text fields", () => {
  const file = buildCalendarFile(email, { now: reference });
  assert.ok(
    file.content.includes("SUMMARY:MailMate: Budget forecast\\; numbers due Friday\\, before 5pm")
  );

  // Unfold continuation lines before checking prose that may span a fold.
  const unfolded = file.content.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("The reply is not sent automatically"));
});

test("folds physical lines to 75 octets or fewer", () => {
  const file = buildCalendarFile(
    {
      ...email,
      subject: "A very long subject line ".repeat(12)
    },
    { now: reference }
  );

  for (const line of file.content.split("\r\n")) {
    assert.ok(
      new TextEncoder().encode(line).length <= 75,
      `line too long (${line.length} chars): ${line.slice(0, 40)}…`
    );
  }
});

test("gives the file a readable, stable name", () => {
  const file = buildCalendarFile(email, { now: reference });
  assert.equal(file.filename, "mailmate-finance-budget-01.ics");
});

test("returns null when the message has no deadline", () => {
  assert.equal(buildCalendarFile({ ...email, deadline: null }, { now: reference }), null);
  assert.equal(buildCalendarFile({ id: "x", subject: "No date" }, { now: reference }), null);
});

test("formats and escapes primitives", () => {
  assert.equal(formatIcsDateTime(new Date("2026-01-02T03:04:05Z")), "20260102T030405Z");
  assert.equal(escapeIcsText("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
  assert.equal(foldIcsLine("short"), "short");
  assert.throws(() => formatIcsDateTime(new Date("nope")), TypeError);
});
