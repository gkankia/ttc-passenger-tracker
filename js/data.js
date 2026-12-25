// The figures and everything calculated from them. No DOM here, so it can be run in Node as it is.

export const MODES = ['bus', 'metro', 'minibus', 'cable'];
export const DAY = 86400000;

// Days whose figures belong to another date. 07.12.2026: collected at 04:10 Tbilisi time on the 8th, before TTC had
// swapped in the new day, so it holds Sunday the 6th's figures.
const MISDATED = new Set(['2026-12-07']);

export const keyOf = t => new Date(t).toISOString().slice(0, 10);
export const timeOf = key => Date.parse(key + 'T00:00:00Z');
export const weekdayOf = t => (new Date(t).getUTCDay() + 6) % 7;   // 0 = Monday

/* ---------- public holidays (Labour Code: 14 fixed days + 4 at Orthodox Easter) ---------- */
const FIXED = {
  '01-01': 'newYear', '01-02': 'newYear', '01-07': 'christmas', '01-19': 'epiphany', '03-03': 'mothers',
  '03-08': 'womens', '04-09': 'unity', '05-09': 'victory', '05-12': 'andrew', '05-17': 'family',
  '05-26': 'independence', '08-28': 'mariamoba', '10-14': 'svetitskhovloba', '11-23': 'giorgoba',
};
export function orthodoxEaster(year) {   // Meeus' Julian algorithm, +13 days to the civil calendar (1900–2099)
  const d = (19 * (year % 19) + 15) % 30;
  const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day) + 13 * DAY;
}
export function holidayOf(t) {
  const key = keyOf(t);
  if (FIXED[key.slice(5)]) return FIXED[key.slice(5)];
  const diff = Math.round((t - orthodoxEaster(+key.slice(0, 4))) / DAY);
  return diff >= -2 && diff <= 1 ? 'easter' : null;
}

/* ---------- loading ---------- */
const num = v => (typeof v === 'number' && isFinite(v) && v > 0 ? v : null);

// → every calendar day from the first to the last, each with a status:
//   ok · missing (never collected) · frozen (TTC repeated the day before) · misdated
export function prepare(rows) {
  const by = new Map();
  for (const r of rows) {
    const m = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(r.date || '');
    if (m) by.set(`${m[3]}-${m[2]}-${m[1]}`, r);
  }
  const keys = [...by.keys()].sort();
  const days = [];
  if (!keys.length) return days;
  let before = null;
  for (let t = timeOf(keys[0]); t <= timeOf(keys[keys.length - 1]); t += DAY) {
    const key = keyOf(t), r = by.get(key);
    const day = { key, t, wd: weekdayOf(t), holiday: holidayOf(t), status: 'missing', i: days.length };
    for (const m of MODES) day[m] = r ? num(r[m]) : null;
    day.total = r ? MODES.reduce((s, m) => s + (day[m] || 0), 0) || null : null;
    if (r && day.total) {
      // two real days never agree to the last trip in three modes at once
      const same = before ? MODES.filter(m => day[m] !== null && day[m] === before[m]).length : 0;
      day.status = MISDATED.has(key) ? 'misdated' : same >= 3 ? 'frozen' : 'ok';
      before = day;
    }
    days.push(day);
  }
  return days;
}

/* ---------- calculations ---------- */
export const val = (day, mode) => (day && day.status === 'ok' ? day[mode] : null);
export const mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
export const pct = (now, then) => (now === null || now === undefined || !then ? null : (now - then) / then * 100);
const median = a => {
  const s = [...a].sort((x, y) => x - y), n = s.length;
  return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null;
};
const values = (days, mode) => days.map(d => val(d, mode)).filter(v => v !== null);

const balanced = (days, mode) => {
  const w = [0, 1, 2, 3, 4, 5, 6].map(k => mean(values(days.filter(d => d.wd === k), mode)));
  return w.includes(null) ? null : mean(w);
};

export const lastOk = days => { for (let i = days.length - 1; i >= 0; i--) if (days[i].status === 'ok') return days[i]; return null; };
export function stepOk(days, i, dir) {
  for (let j = i + dir; j >= 0 && j < days.length; j += dir) if (days[j].status === 'ok') return days[j];
  return null;
}

// The usual figure for a day: the average of the last four ordinary days with the same weekday (within six weeks)
export function usual(days, i, mode) {
  const found = [];
  for (let j = i - 7; j >= 0 && j >= i - 42 && found.length < 4; j -= 7) {
    const v = val(days[j], mode);
    if (v !== null && !days[j].holiday) found.push(v);
  }
  return found.length >= 2 ? mean(found) : null;
}

export function movingAverage(days, i, mode) {   // the seven days up to and including i; one may be missing
  if (i < 6 || val(days[i], mode) === null) return null;
  const v = values(days.slice(i - 6, i + 1), mode);
  return v.length >= 6 ? mean(v) : null;
}

const NEED = { day: 1, week: 5, month: 7 };   // recorded days an average needs before it is shown
export function buckets(days, from, to, gran, mode) {
  const out = [];
  for (let i = from; i <= to; i++) {
    const d = days[i];
    const id = gran === 'day' ? d.key : gran === 'month' ? d.key.slice(0, 7) : keyOf(d.t - d.wd * DAY);
    let b = out[out.length - 1];
    if (!b || b.id !== id) out.push(b = { id, from: i, to: i });
    b.to = i;
  }
  for (const b of out) {
    const v = values(days.slice(b.from, b.to + 1), mode);
    b.n = v.length;
    b.v = v.length >= NEED[gran] ? mean(v) : null;
  }
  return out;
}

export function rangeStats(days, from, to, mode) {
  const slice = days.slice(from, to + 1), v = values(slice, mode);
  let hi = null, lo = null;
  for (const d of slice) {
    const x = val(d, mode);
    if (x === null) continue;
    if (!hi || x > hi[mode]) hi = d;
    if (!lo || x < lo[mode]) lo = d;
  }
  // the period of the same length just before, when both are mostly recorded. Each weekday counts equally on both
  // sides, so a missing Tuesday on one of them doesn't look like a change
  const len = to - from + 1;
  let before = null;
  if (len >= 28 && from - len >= 0) {
    const prior = days.slice(from - len, from);
    const enough = v.length >= len * 0.75 && values(prior, mode).length >= len * 0.75;
    if (enough) before = { from: from - len, to: from - 1, change: pct(balanced(slice, mode), balanced(prior, mode)) };
  }
  return { n: v.length, avg: mean(v), sum: v.reduce((s, x) => s + x, 0), hi, lo, before };
}

export function weekdayProfile(days, mode) {   // ordinary days only
  return [0, 1, 2, 3, 4, 5, 6].map(w => {
    const v = values(days.filter(d => d.wd === w && !d.holiday), mode);
    return { wd: w, n: v.length, v: mean(v) };
  });
}

// How far each day was from the ordinary days around it: same weekday, four weeks either side
export function deviations(days, mode) {
  const out = [];
  for (const d of days) {
    const v = val(d, mode);
    if (v === null) continue;
    const near = [];
    for (let k = -4; k <= 4; k++) {
      const o = k && days[d.i + k * 7];
      if (o && !o.holiday && val(o, mode) !== null) near.push(val(o, mode));
    }
    if (near.length >= 3) out.push({ day: d, v, usual: median(near), change: pct(v, median(near)) });
  }
  return out;
}

export function gaps(days, from, to, min = 3) {   // stretches without a usable figure
  const out = [];
  for (let i = from; i <= to; i++) {
    if (days[i].status === 'ok') continue;
    let j = i;
    while (j < to && days[j + 1].status !== 'ok') j++;
    if (j - i + 1 >= min) out.push({ from: i, to: j });
    i = j;
  }
  return out;
}

export function toCSV(days) {
  const rows = days.map(d => [d.key, ...MODES.map(m => d[m] ?? ''), d.total ?? '', d.holiday ? 1 : 0, d.status].join(','));
  return ['date', ...MODES, 'total', 'public_holiday', 'status'].join(',') + '\n' + rows.join('\n') + '\n';
}
