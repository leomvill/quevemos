import "server-only";
import { createHash, createHmac } from "crypto";

// Token para suscribirse al calendario sin sesión (las apps de calendario no mandan cookies).
const key = () => createHash("sha256").update(`qv-ical|${process.env.ICAL_SECRET || process.env.DATABASE_URL || ""}`).digest();
export const icalToken = (userId: string) => createHmac("sha256", key()).update(userId).digest("hex").slice(0, 32);
export const icalTokenOk = (userId: string, t: string | null) => !!t && t === icalToken(userId);

export type IcalEvent = { uid: string; date: string; title: string; description: string; url?: string };

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// las líneas de iCalendar no deben pasar de 75 bytes: se doblan con un espacio al inicio
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 74) {
      out.push(cur);
      cur = " " + ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}
const ymd = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10);

export function buildIcal(name: string, events: IcalEvent[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Que vemos//Estrenos//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(name)}`,
    "X-WR-TIMEZONE:America/Mexico_City",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(e.description)}`,
      ...(e.url ? [`URL:${e.url}`] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
