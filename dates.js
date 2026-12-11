// Date helpers. Every daily record is keyed by a 'YYYY-MM-DD' string in the
// user's chosen time zone (default Asia/Kuala_Lumpur), so a day resets at local
// midnight there regardless of the device clock's region.

let TZ = 'Asia/Kuala_Lumpur';

export function setTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    TZ = tz;
  } catch {
    TZ = 'Asia/Kuala_Lumpur';
  }
}
export const getTimeZone = () => TZ;

/** Date key for an instant (default: now) in the active time zone. */
export function dateKey(instant = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(instant);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export const todayKey = () => dateKey(new Date());

/** Local clock time "HH:MM" in the active time zone. */
export function timeNow(instant = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(instant);
}

// Calendar arithmetic on keys uses UTC noon to avoid any DST edge.
function keyToUTC(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}
function utcToKey(dt) {
  return dt.toISOString().slice(0, 10);
}
export function addDays(key, n) {
  const dt = keyToUTC(key);
  dt.setUTCDate(dt.getUTCDate() + n);
  return utcToKey(dt);
}
export function diffDays(a, b) {
  // days from a to b
  return Math.round((keyToUTC(b) - keyToUTC(a)) / 86400000);
}
export function isValidKey(key) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && utcToKey(keyToUTC(key)) === key;
}
/** Monday-based start of week. */
export function startOfWeek(key) {
  const dow = keyToUTC(key).getUTCDay(); // 0 Sun
  const offset = (dow + 6) % 7;
  return addDays(key, -offset);
}
export function startOfMonth(key) {
  return key.slice(0, 8) + '01';
}
export function endOfMonth(key) {
  const [y, m] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m, 0, 12));
  return utcToKey(dt);
}
export function rangeKeys(from, to) {
  const out = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}
const fmt = (key, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(keyToUTC(key));
export const fmtLong = (key) => fmt(key, { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtShort = (key) => fmt(key, { day: 'numeric', month: 'short' });
export const fmtDow = (key) => fmt(key, { weekday: 'short' });
export const fmtDayMonthYear = (key) => fmt(key, { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtMonth = (key) => fmt(key, { month: 'long', year: 'numeric' });

/** Human label relative to today. */
export function relativeLabel(key) {
  const t = todayKey();
  const d = diffDays(t, key);
  if (d === 0) return 'Today';
  if (d === -1) return 'Yesterday';
  if (d === 1) return 'Tomorrow';
  return fmt(key, { weekday: 'short', day: 'numeric', month: 'short' });
}
