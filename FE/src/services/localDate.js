export function localDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftLocalDate(date, days) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return Number.isFinite(shifted.getTime()) && shifted.getFullYear() <= 9999
    ? localDateKey(shifted) : '';
}

export function timestampDateKey(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return Number.isFinite(date.getTime()) ? localDateKey(date) : '';
}
