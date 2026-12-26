/** Convert a salon-local datetime input (YYYY-MM-DDTHH:mm) into an ISO UTC timestamp. */
export function salonLocalDateTimeToIso(value: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error('Invalid local date and time.');
  const [, year, month, day, hour, minute] = match;
  const target = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  let guess = target;
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(guess)).map((part) => [part.type, part.value]));
    const observed = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour), Number(parts.minute), Number(parts.second),
    );
    const correction = target - observed;
    guess += correction;
    if (correction === 0) break;
  }
  const result = new Date(guess);
  if (Number.isNaN(result.getTime())) throw new Error('Invalid local date and time.');
  return result.toISOString();
}

export function formatInSalonTime(value: string, timeZone: string, locale = 'en-AE'): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone, dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value));
}

export function todayInSalonTime(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return fields.year + '-' + fields.month + '-' + fields.day;
}
