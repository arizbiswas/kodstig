// Påminnelse i kalendern: en .ics-fil som eleven själv lägger in i sin kalender.
// Inget skickas någonstans och ingen server behövs. Påminnelsen är avstängd från
// början och erbjuds först efter den första avklarade lektionen.

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
const local = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
// Text i ics måste ha \, ; , och radbrytningar kodade.
const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/**
 * Bygger en återkommande daglig händelse (10 minuter) med en påminnelse.
 * @param {{hour:number, minute?:number, url:string, minutes?:number, now?:Date}} o
 */
export function buildIcs({ hour, minute = 0, url, minutes = 10, now = new Date() }) {
  const start = new Date(now);
  start.setHours(hour, minute, 0, 0);
  if (start <= now) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + minutes * 60000);
  const uid = `kodstig-${stamp(now)}-${Math.random().toString(36).slice(2, 8)}@kodstig`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kodstig//Påminnelse//SV',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${icsText('Kodstig: dagens kodstund')}`,
    `DESCRIPTION:${icsText(`${minutes} minuter räcker. Fortsätt här: ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText('Dags för Kodstig')}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Laddar ner påminnelsen som en fil (bara i webbläsaren). */
export function downloadIcs(text, name = 'kodstig-paminnelse.ics') {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const REMINDER_TIMES = [
  { hour: 7, label: 'Morgon 07:00' },
  { hour: 16, label: 'Eftermiddag 16:00' },
  { hour: 19, label: 'Kväll 19:00' },
];

/** Appens adress, utan hash, så att kalenderlänken öppnar lärstigen. */
export function appUrl(loc = globalThis.location) {
  if (!loc) return 'https://arizbiswas.github.io/kodstig/';
  return `${loc.origin}${loc.pathname}#/lar`;
}
