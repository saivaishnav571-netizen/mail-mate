/**
 * Deterministic iCalendar (RFC 5545) export for an extracted deadline.
 *
 * The file is built in memory and handed to the browser as a Blob, so nothing
 * leaves the page. Everything here is pure apart from the Blob wrapper, which
 * keeps the builder testable under Node.
 */

const CRLF = "\r\n";
const LINE_LIMIT = 75;
const encoder = new TextEncoder();

function pad(value, width = 2) {
  return String(value).padStart(width, "0");
}

/** UTC timestamp in the basic format iCalendar requires: 20261120T170000Z */
export function formatIcsDateTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("formatIcsDateTime expects a valid Date");
  }
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/** Escape backslash, semicolons, commas and newlines as RFC 5545 requires. */
export function escapeIcsText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Fold a content line so no physical line exceeds 75 octets.
 * Continuation lines begin with a single space, so they carry 74 octets.
 */
export function foldIcsLine(line, limit = LINE_LIMIT) {
  const text = String(line);
  if (encoder.encode(text).length <= limit) return text;

  const parts = [];
  let current = "";
  let currentBytes = 0;
  let budget = limit;

  for (const char of text) {
    const size = encoder.encode(char).length;
    if (currentBytes + size > budget) {
      parts.push(current);
      current = "";
      currentBytes = 0;
      budget = limit - 1;
    }
    current += char;
    currentBytes += size;
  }
  if (current) parts.push(current);

  return parts.join(`${CRLF} `);
}

function slugify(value) {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "deadline";
}

/**
 * Build a one-event calendar for an analysed email.
 * Returns null when the message has no extracted deadline.
 */
export function buildCalendarFile(email, { now = new Date(), durationMinutes = 30 } = {}) {
  const start = email?.deadline?.date;
  if (!(start instanceof Date) || Number.isNaN(start.getTime())) return null;

  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const subject = email.subject || "MailMate deadline";
  const sender = email.from?.name || email.from?.email || "Unknown sender";
  const action = email.actions?.[0] || email.deadline.label || "Deadline extracted by MailMate";

  const description = [
    `From: ${sender}`,
    email.from?.email ? `Reply to: ${email.from.email}` : null,
    `Deadline: ${email.deadline.label || formatIcsDateTime(start)}`,
    `Next action: ${action}`,
    "",
    "Exported from the MailMate demo. The reply is not sent automatically."
  ]
    .filter((line) => line !== null)
    .join("\n");

  const uid = `mailmate-${slugify(email.id || subject)}@mailmate.local`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MailMate//Triage desk//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDateTime(now)}`,
    `DTSTART:${formatIcsDateTime(start)}`,
    `DTEND:${formatIcsDateTime(end)}`,
    `SUMMARY:${escapeIcsText(`MailMate: ${subject}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "STATUS:CONFIRMED",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Deadline: ${subject}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];

  return {
    content: `${lines.map((line) => foldIcsLine(line)).join(CRLF)}${CRLF}`,
    filename: `mailmate-${slugify(email.id || subject)}.ics`
  };
}

export function icsBlob(content) {
  return new Blob([content], { type: "text/calendar;charset=utf-8" });
}
