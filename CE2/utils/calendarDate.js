const serverTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// UTC is used to do arithmetic on calendar dates without DST changing the day length.
function calendarKey(date) {
  return [
    String(date.getUTCFullYear()).padStart(4, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0')
  ].join('-');
}

function parseDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && calendarKey(date) === value ? date : null;
}

function calendarKeyInZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${year.padStart(4, '0')}-${month}-${day}`;
}

function resolveTimeZone(value) {
  if (typeof value !== 'string') return serverTimeZone;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return serverTimeZone;
  }
}

module.exports = { calendarKey, parseDateKey, calendarKeyInZone, resolveTimeZone };

