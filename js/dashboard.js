import {
  MODES, prepare, val, pct, lastOk, stepOk, usual, movingAverage, buckets, rangeStats, weekdayProfile, deviations, gaps, toCSV,
} from './data.js';
import { chart, spark, esc } from './charts.js';
import {
  t, setLang, getLang, holidayName, weekday, weekdayShort, weekdayLetter, monthName, monthShort, n0, compact, percent, signed, dShort, dLong, dMed,
} from './i18n.js';

const $ = id => document.getElementById(id);
const VIEWS = ['overview', 'trends', 'patterns', 'data'];
const LENSES = ['total', ...MODES];
const RANGES = { r28: 28, r91: 91, r182: 182, rall: Infinity };
const GRANS = { day: 1, week: 42, month: 84 };   // the shortest period each grouping makes sense for
const colour = m => `var(--${m})`;

const ICON = {
  overview: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  trends: '<path d="M4 17l5-6 4 3.5L20 7"/><path d="M15.5 7H20v4.5"/>',
  patterns: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
  data: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M4 10h16M4 14.5h16M10 10v9"/>',
  prev: '<path d="M14.5 6 8.5 12l6 6"/>', next: '<path d="M9.5 6l6 6-6 6"/>',
  theme: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
  share: '<path d="M12 14.5V4M8 7.5 12 4l4 3.5"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.500v6A1.5 1.5 0 0 0 6.500 20h11a1.5 1.5 0 0 0 1.500-1.500v-6a1.5 1.5 0 0 0-1.500-1.500H16"/>',
  down: '<path d="M12 4v10.500M8 11l4 3.500 4-3.500M5 19.500h14"/>',
  bus: '<rect x="5" y="4" width="14" height="14" rx="3"/><path d="M5 12h14M8 18v2M16 18v2M8.500 15h.01M15.500 15h.01"/>',
  metro: '<path d="M7 4h10a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M12 4v7M9 17l-2 3M15 17l2 3M8.500 14h.01M15.500 14h.01"/>',
  minibus: '<path d="M3 16V8a2 2 0 0 1 2-2h9.500l5 5.500 1.500 1V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 11.500h16.500M10 6v5.500"/><circle cx="7.500" cy="17.500" r="1.800"/><circle cx="16.500" cy="17.500" r="1.800"/>',
  cable: '<path d="M3 7.500 21 4M12 5.800V10"/><rect x="5.500" y="10" width="13" height="10" rx="3"/><path d="M5.500 15h13M12 10v5"/>',
};
const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- state: the address holds it, so every view can be linked to ---------- */
const S = { view: 'overview', mode: 'total', range: 'r91', from: 0, to: 0, gran: 'day', day: null, month: null, year: null, out: 'others' };
let days = [], latest = null, first = null;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

function setRange(r) {
  S.range = r;
  S.to = latest.i;
  S.from = Math.max(0, latest.i - RANGES[r] + 1);
}
const spanOf = () => S.to - S.from + 1;
const effGran = () => (spanOf() >= GRANS[S.gran] ? S.gran : 'day');

function readHash() {
  const [view, q] = location.hash.slice(1).split('?'), p = new URLSearchParams(q || '');
  S.view = VIEWS.includes(view) ? view : 'overview';
  if (LENSES.includes(p.get('mode'))) S.mode = p.get('mode');
  if (Object.hasOwn(GRANS, p.get('by') || '')) S.gran = p.get('by');
  const at = k => days.findIndex(d => d.key === p.get(k));
  if (Object.hasOwn(RANGES, p.get('period') || '')) setRange(p.get('period'));
  else if (at('from') >= 0 && at('to') > at('from')) Object.assign(S, { range: 'custom', from: at('from'), to: at('to') });
  S.day = at('day') >= 0 ? at('day') : latest.i;
}
function writeHash(push) {
  const p = new URLSearchParams();
  if (S.view === 'overview' && S.day !== latest.i) p.set('day', days[S.day].key);
  if ((S.view === 'trends' || S.view === 'patterns') && S.mode !== 'total') p.set('mode', S.mode);
  if (S.view === 'trends') {
    if (S.range === 'custom') { p.set('from', days[S.from].key); p.set('to', days[S.to].key); } else if (S.range !== 'r91') p.set('period', S.range);
    if (S.gran !== 'day') p.set('by', S.gran);
  }
  const h = `#${S.view}${p.size ? '?' + p : ''}`;
  if (h !== location.hash) history[push ? 'pushState' : 'replaceState'](null, '', h);
}

/* ---------- small pieces ---------- */
function delta(change, label) {
  if (change === null) return `<span class="delta none"><b>—</b> <span>${esc(label)}</span></span>`;
  const flat = Math.abs(change) < 0.05, dir = flat ? 'flat' : change > 0 ? 'up' : 'down';
  return `<span class="delta ${dir}"><b><i aria-hidden="true">${{ up: '▲', down: '▼', flat: '●' }[dir]}</i>${signed(change)}</b> <span>${esc(label)}</span></span>`;
}
const pills = (act, items, on, label, off = () => false) => `<div class="pills glass" role="group" aria-label="${esc(label)}">${items.map(([k, text, m]) =>
  `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${k === on}"${off(k) ? ' disabled' : ''}>${m ? `<i class="key" style="background:${colour(m)}"></i>` : ''}${esc(text)}</button>`).join('')}</div>`;
const modePills = () => pills('mode', LENSES.map(m => [m, t(m), m]), S.mode, t('mode'));
const head = (h, note = '', extra = '') => `<div class="head"><h2>${esc(h)}</h2>${note ? `<p>${esc(note)}</p>` : ''}${extra}</div>`;
const slot = (id, h) => `<div class="plot" id="${id}" style="height:${h}px"></div>`;

// charts are drawn once their box has a width, and again when it changes
let drawers = [];
const draw = (id, fn) => drawers.push([id, fn]);
function drawAll() {
  for (const [id, fn] of drawers) {
    const box = $(id);
    if (!box || !box.clientWidth) continue;
    const { svg, tip, click } = fn(box.clientWidth, box.clientHeight);
    box.innerHTML = svg;
    if (tip) hover(box, tip, click);
  }
}

/* ---------- tooltip ---------- */
// rows: [{ value, label, mode }]
function showTip(title, rows, x, y) {
  const tip = $('tip');
  tip.replaceChildren();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  tip.append(el('p', 'tip-t', title));
  for (const r of rows) {
    const p = el('p', 'tip-r'), k = el('i', r.mode ? 'stroke' : 'stroke clear');
    if (r.mode) k.style.background = colour(r.mode);
    p.append(k, el('b', '', r.value), el('span', '', r.label || ''));
    tip.append(p);
  }
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight, W = document.documentElement.clientWidth;
  const left = x + 16 + w > W - 8 ? x - 16 - w : x + 16;
  tip.style.transform = `translate(${Math.max(8, Math.min(left, W - w - 8))}px, ${Math.max(8, y - h - 12)}px)`;
}
const hideTip = () => { $('tip').hidden = true; };

function hover(box, tip, click) {
  const svg = box.firstElementChild, { left, band, n, kind } = svg.dataset, L = +left, B = +band, N = +n;
  const cross = svg.querySelector('.c-cross');
  let at = -1;
  const show = (i, cy) => {
    at = Math.max(0, Math.min(N - 1, i));
    const r = svg.getBoundingClientRect(), x = L + B * (at + 0.5);
    svg.querySelector('.hot')?.classList.remove('hot');
    if (kind === 'cols') svg.querySelector(`[data-i="${at}"]`)?.classList.add('hot');
    else { cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.classList.add('on'); }
    const c = tip(at);
    showTip(c.title, c.rows, r.left + x, cy ?? r.top + r.height / 2);
  };
  const clear = () => { at = -1; cross.classList.remove('on'); svg.querySelector('.hot')?.classList.remove('hot'); hideTip(); };
  const idx = e => Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / B);
  svg.addEventListener('pointermove', e => show(idx(e), e.clientY));
  svg.addEventListener('pointerdown', e => show(idx(e), e.clientY));
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') clear(); });
  svg.addEventListener('blur', clear);
  svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) show(at < 0 ? N - 1 : at); });
  svg.addEventListener('keydown', e => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: N - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); show(to); }
    if (e.key === 'Escape') clear();
    if ((e.key === 'Enter' || e.key === ' ') && click && at >= 0) { e.preventDefault(); click(at); }
  });
  if (click) { svg.classList.add('tap'); svg.addEventListener('click', e => { const i = idx(e); if (i >= 0 && i < N) click(i); }); }
}

/* ---------- axis labels ---------- */
function dayTicks(from, to, width) {
  const n = to - from + 1, max = Math.max(2, Math.floor((width - 62) / 62)), out = [];
  if (n > 62) {   // the first of each month
    const firsts = [];
    for (let i = from; i <= to; i++) if (days[i].key.endsWith('-01')) firsts.push(i);
    const every = Math.ceil(firsts.length / max);
    firsts.forEach((i, k) => { if (k % every === 0) out.push({ i: i - from, text: monthShort(+days[i].key.slice(5, 7) - 1) }); });
  } else {
    const every = Math.max(1, Math.ceil(n / max));
    for (let i = to; i >= from; i -= every) out.unshift({ i: i - from, text: dShort(days[i].t) });
  }
  return out;
}
function bucketTicks(bs, gran, width) {
  const max = Math.max(2, Math.floor((width - 62) / (gran === 'month' ? 34 : 50)));
  const monthOf = b => +days[b.from].key.slice(5, 7) - 1;
  const at = gran === 'month' ? bs.map((b, i) => i) : bs.map((b, i) => i).filter(i => i && monthOf(bs[i]) !== monthOf(bs[i - 1]));
  const every = Math.ceil(at.length / max);
  return at.filter((_, k) => k % every === 0).map(i => ({ i, text: monthShort(monthOf(bs[i])) }));
}
const bucketTitle = (b, gran) => (gran === 'day' ? `${weekday(days[b.from].wd)}, ${dLong(days[b.from].t)}`
  : gran === 'month' ? `${monthName(+b.id.slice(5, 7) - 1)} ${b.id.slice(0, 4)}` : `${dShort(days[b.from].t)} – ${dMed(days[b.to].t)}`);
const dayNote = d => (d.status !== 'ok' ? [{ value: t(d.status) }] : d.holiday ? [{ value: holidayName(d.holiday) }] : []);

/* ---------- overview ---------- */
function overview() {
  const d = days[S.day], before = days[S.day - 1], ok = d.status === 'ok';
  const back = stepOk(days, d.i, -1), fwd = stepOk(days, d.i, 1);
  const chg = m => pct(val(d, m), usual(days, d.i, m));
  const share = MODES.map(m => (ok && d[m] ? d[m] / d.total * 100 : 0));

  const r = rangeStats(days, Math.max(0, latest.i - 27), latest.i, 'total');
  const prof = weekdayProfile(days, 'total').filter(p => p.v !== null).sort((a, b) => b.v - a.v)[0];
  const rec = rangeStats(days, 0, latest.i, 'total').hi;

  // the four weeks around the chosen day; the newest four when it is among them
  const end = S.day > latest.i - 28 ? latest.i : Math.min(latest.i, S.day + 13), start = Math.max(0, end - 27);
  const win = days.slice(start, end + 1);
  draw('ov-days', (w, h) => ({
    svg: chart({
      w, h, n: win.length, kind: 'cols', color: colour('total'), label: `${t('lastWeeks')}. ${t('tapDay')}`, fmt: compact,
      cols: win.map(x => ({ v: val(x, 'total'), sel: x.i === S.day, dim: x.i !== S.day })),
      shade: win.flatMap((x, i) => (x.wd > 4 ? [i] : [])), marks: ok ? [{ i: S.day - start, text: compact(d.total) }] : [],
      ticks: dayTicks(start, end, w),
    }),
    tip: i => ({ title: `${weekday(win[i].wd)}, ${dLong(win[i].t)}`, rows: [...(val(win[i], 'total') === null ? [] : [{ value: n0(win[i].total), label: t('trips') }]), ...dayNote(win[i])] }),
    click: i => { if (win[i].status === 'ok') go({ day: win[i].i }); },
  }));

  return `
  <h1>${esc(t('title'))}</h1>
  <div class="grid ov">
    <section class="card hero">
      <div class="stepper">
        <button type="button" class="round" data-act="step" data-v="${back ? back.i : ''}" aria-label="${esc(t('prevDay'))}"${back ? '' : ' disabled'}>${icon('prev')}</button>
        <label class="datepick"><b>${dLong(d.t)}</b><span>${esc(weekday(d.wd))}${d.holiday ? ` · ${esc(holidayName(d.holiday))}` : ''}</span>
          <input type="date" data-act="day" aria-label="${esc(t('pickDay'))}" min="${first.key}" max="${latest.key}" value="${d.key}"></label>
        <button type="button" class="round" data-act="step" data-v="${fwd ? fwd.i : ''}" aria-label="${esc(t('nextDay'))}"${fwd ? '' : ' disabled'}>${icon('next')}</button>
        ${d.i === latest.i ? `<span class="chip">${esc(t('latest'))}</span>` : `<button type="button" class="chip link" data-act="step" data-v="${latest.i}">${esc(t('toLatest'))}</button>`}
      </div>
      <p class="big">${ok ? n0(d.total) : '—'}<span>${esc(ok ? t('trips') : t(d.status))}</span></p>
      <div class="deltas">${ok ? delta(chg('total'), t('vsUsual', d.wd)) + delta(pct(d.total, val(before, 'total')), t('vsPrev')) : ''}</div>
      ${ok ? `<div class="share" role="img" aria-label="${esc(t('split') + ': ' + MODES.map((m, i) => `${t(m)} ${percent(share[i])}`).join(', '))}">
        ${MODES.map((m, i) => (share[i] ? `<i class="on-${m}" style="flex:${share[i]} 0 0;background:${colour(m)}">${share[i] > 9 ? Math.round(share[i]) + '%' : ''}</i>` : '')).join('')}</div>
      <p class="legend">${MODES.map(m => `<span><i class="key" style="background:${colour(m)}"></i>${esc(t(m))}</span>`).join('')}</p>` : ''}
    </section>
    ${MODES.map(m => `<button type="button" class="card tile" data-act="open" data-v="${m}">
      <span class="tile-h"><i class="badge on-${m}" style="background:${colour(m)}">${icon(m)}</i>${esc(t(m))}</span>
      <span class="num">${n0(val(d, m))}</span>
      ${delta(chg(m), t('vsShort', d.wd))}
      ${spark(days.slice(Math.max(0, d.i - 27), d.i + 1).map(x => val(x, m)), colour(m))}
    </button>`).join('')}
    <section class="card wide">${head(t('lastWeeks'), t('tapDay'))}${slot('ov-days', 210)}</section>
    <button type="button" class="card fact" data-act="fact" data-v="avg"><span>${esc(t('avg28'))}</span><b>${n0(r.avg)}</b>${delta(r.before ? r.before.change : null, r.before ? t('vs4') : t('noPrior'))}</button>
    <button type="button" class="card fact" data-act="fact" data-v="weekday"><span>${esc(t('busiestWd'))}</span><b>${prof ? esc(weekday(prof.wd)) : '—'}</b><small>${prof ? `${n0(prof.v)} ${esc(t('avgShort'))}` : ''}</small></button>
    <button type="button" class="card fact" data-act="step" data-v="${rec.i}"><span>${esc(t('record'))}</span><b>${n0(rec.total)}</b><small>${dLong(rec.t)}</small></button>
  </div>`;
}

/* ---------- trends ---------- */
function trends() {
  const m = S.mode, gran = effGran(), { from, to } = S, st = rangeStats(days, from, to, m);
  const bs = buckets(days, from, to, gran, m), daily = gran === 'day', smooth = daily && spanOf() >= 21;
  const label = daily ? t('daily') : t(gran === 'week' ? 'weekAvg' : 'monthAvg');

  draw('tr-main', (w, h) => {
    const base = { w, h, n: bs.length, color: colour(m), fmt: compact, label: `${t(m)}: ${label}`, ticks: daily ? dayTicks(from, to, w) : bucketTicks(bs, gran, w) };
    const ma = smooth ? bs.map(b => movingAverage(days, b.from, m)) : null, v = bs.map(b => b.v);
    const svg = gran === 'month' ? chart({ ...base, kind: 'cols', cols: bs.map(b => ({ v: b.v })) }) : chart({
      ...base, kind: 'lines',
      lines: smooth ? [{ v, color: colour(m), width: 1.25, faint: true, area: true }, { v: ma, color: colour(m), width: 2.5, end: true }] : [{ v, color: colour(m), area: true, end: true }],
      shade: daily && spanOf() <= 92 ? bs.flatMap((b, i) => (days[b.from].wd > 4 ? [i] : [])) : [],
      dots: daily ? bs.flatMap((b, i) => (days[b.from].holiday ? [i] : [])) : [],
      gaps: daily ? gaps(days, from, to).map(g => ({ from: g.from - from, to: g.to - from })) : [], gapText: t('noData'),
    });
    return {
      svg,
      tip: i => {
        const b = bs[i], d = days[b.from], rows = [];
        if (b.v !== null) rows.push({ value: n0(b.v), label: label, mode: m });
        if (daily) {
          if (smooth && ma[i] !== null) rows.push({ value: n0(ma[i]), label: t('ma') });
          rows.push(...dayNote(d));
        } else rows.push({ value: b.v === null ? t('noData') : t('days', b.n) });
        return { title: bucketTitle(b, gran), rows };
      },
    };
  });

  for (const k of MODES) {
    const kb = buckets(days, from, to, gran === 'day' && spanOf() > 120 ? 'week' : gran, k);
    const g = gran === 'day' && spanOf() > 120 ? 'week' : gran;
    draw(`sm-${k}`, (w, h) => ({
      svg: chart({
        w, h, n: kb.length, kind: g === 'month' ? 'cols' : 'lines', small: true, color: colour(k), fmt: compact, label: t(k),
        cols: kb.map(b => ({ v: b.v })), lines: [{ v: kb.map(b => b.v), color: colour(k), width: 1.75, area: true }],
        ticks: g === 'day' ? dayTicks(from, to, w) : bucketTicks(kb, g, w),
      }),
      tip: i => ({ title: bucketTitle(kb[i], g), rows: [{ value: kb[i].v === null ? t('noData') : n0(kb[i].v), label: kb[i].v === null ? '' : g === 'day' ? t(k) : t('perDay'), mode: k }] }),
    }));
  }

  const stat = (h, big, small) => `<div><dt>${esc(h)}</dt><dd><b>${big}</b><small>${small}</small></dd></div>`;
  return `
  <h1>${esc(t('trends'))}</h1>
  <div class="filters">
    ${modePills()}
    ${pills('range', Object.keys(RANGES).map(k => [k, t(k)]), S.range, t('range'))}
    ${pills('gran', Object.keys(GRANS).map(k => [k, t(k)]), gran, t('gran'), k => spanOf() < GRANS[k])}
    <div class="dates glass"><input type="date" data-act="from" aria-label="${esc(t('from'))}" min="${first.key}" max="${days[S.to].key}" value="${days[S.from].key}"><span>–</span><input type="date" data-act="to" aria-label="${esc(t('to'))}" min="${days[S.from].key}" max="${latest.key}" value="${days[S.to].key}"></div>
  </div>
  <section class="card">
    <dl class="stats">
      ${stat(t('average'), n0(st.avg), `${st.n} ${esc(t('recorded'))}`)}
      ${stat(t('change'), st.before ? delta(st.before.change, '') : '—', st.before ? `${dShort(days[st.before.from].t)} – ${dShort(days[st.before.to].t)}` : esc(t('noPrior')))}
      ${stat(t('highest'), st.hi ? n0(st.hi[m]) : '—', st.hi ? dMed(st.hi.t) : '')}
      ${stat(t('lowest'), st.lo ? n0(st.lo[m]) : '—', st.lo ? dMed(st.lo.t) + (st.lo.holiday ? ` · ${esc(holidayName(st.lo.holiday))}` : '') : '')}
    </dl>
    ${slot('tr-main', 340)}
    <p class="legend">
      <span><i class="stroke${smooth ? ' faint' : ''}" style="background:${colour(m)}"></i>${esc(label)}</span>
      ${smooth ? `<span><i class="stroke thick" style="background:${colour(m)}"></i>${esc(t('ma'))}</span>` : ''}
      ${daily && spanOf() <= 92 ? `<span><i class="key wk"></i>${esc(t('weekend'))}</span>` : ''}
      ${daily ? `<span><i class="dot"></i>${esc(t('holiday'))}</span>` : ''}
    </p>
  </section>
  ${head(t('side'), t('ownScale'))}
  <div class="grid four">${MODES.map(k => `<section class="card mini"><h3><i class="key" style="background:${colour(k)}"></i>${esc(t(k))}</h3>${slot('sm-' + k, 150)}</section>`).join('')}</div>`;
}

/* ---------- patterns ---------- */
function patterns() {
  const m = S.mode, prof = weekdayProfile(days, m), months = buckets(days, 0, latest.i, 'month', m).slice(-12);
  const ends = list => {   // the highest and lowest get their number on the chart
    const v = list.map(x => x.v), k = v.filter(x => x !== null);
    return k.length ? [...new Set([v.indexOf(Math.max(...k)), v.indexOf(Math.min(...k))])].map(i => ({ i, text: compact(v[i]) })) : [];
  };
  draw('pt-week', (w, h) => ({
    svg: chart({ w, h, n: 7, kind: 'cols', color: colour(m), fmt: compact, label: t('byWeekday'), cols: prof, marks: ends(prof), ticks: prof.map((p, i) => ({ i, text: weekdayShort(p.wd) })) }),
    tip: i => ({ title: weekday(i), rows: [{ value: n0(prof[i].v), label: t('avgShort'), mode: m }, { value: t('days', prof[i].n) }] }),
  }));
  draw('pt-month', (w, h) => ({
    svg: chart({ w, h, n: months.length, kind: 'cols', color: colour(m), fmt: compact, label: t('byMonth'), cols: months, marks: ends(months), ticks: bucketTicks(months, 'month', w) }),
    tip: i => ({ title: bucketTitle(months[i], 'month'), rows: [{ value: months[i].v === null ? t('noData') : n0(months[i].v), label: months[i].v === null ? '' : t('perDay'), mode: m }, { value: t('days', months[i].n) }] }),
  }));

  // calendar: shade runs between the 5th and 95th percentile, so one odd day doesn't wash out the rest
  const years = [...new Set(days.map(d => d.key.slice(0, 4)))], year = years.includes(S.year) ? S.year : years[years.length - 1];
  const sorted = days.map(d => val(d, m)).filter(v => v !== null).sort((a, b) => a - b), q = f => sorted[Math.round(f * (sorted.length - 1))];
  const lo = q(0.05), hi = q(0.95), level = v => Math.round(10 + Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))) * 80);
  const cell = d => {
    const v = val(d, m), n = +d.key.slice(8), name = `${dLong(d.t)}${d.holiday ? ', ' + holidayName(d.holiday) : ''}: ${v === null ? t(d.status === 'ok' ? 'noData' : d.status) : n0(v)}`;
    if (v === null) return `<span class="cell void" title="${esc(name)}">${n}</span>`;
    const p = level(v);
    return `<button type="button" class="cell${p > 54 ? ' deep' : p > 40 ? ' half' : ''}${d.holiday ? ' hol' : ''}" style="--p:${p}%" data-act="cal" data-v="${d.i}" title="${esc(name)}" aria-label="${esc(name)}">${n}</button>`;
  };
  const cal = Array.from({ length: 12 }, (_, k) => {
    const list = days.filter(d => d.key.startsWith(`${year}-${String(k + 1).padStart(2, '0')}`));
    if (!list.length) return '';
    const pad = (new Date(Date.UTC(+year, k, 1)).getUTCDay() + 6) % 7 + (+list[0].key.slice(8) - 1);
    return `<div class="month"><h3>${esc(monthName(k))}</h3><div class="cells">${[0, 1, 2, 3, 4, 5, 6].map(w => `<span class="wd" aria-hidden="true">${esc(weekdayLetter(w))}</span>`).join('')}${'<span></span>'.repeat(pad)}${list.map(cell).join('')}</div></div>`;
  }).join('');

  const all = deviations(days, m).filter(x => (S.out === 'holidays') === !!x.day.holiday).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 8);
  const most = Math.max(1, ...all.map(x => Math.abs(x.change)));
  return `
  <h1>${esc(t('patterns'))}</h1>
  <div class="filters">${modePills()}</div>
  <div class="grid two">
    <section class="card">${head(t('byWeekday'), t('byWeekdayNote'))}${slot('pt-week', 230)}</section>
    <section class="card">${head(t('byMonth'), t('byMonthNote'))}${slot('pt-month', 230)}</section>
  </div>
  <section class="card" style="--c:${colour(m)}">
    ${head(t('calendar'), '', years.length > 1 ? pills('year', years.map(y => [y, y]), year, t('year')) : '')}
    <div class="cal ${m === 'total' ? 'mono' : ''}">${cal}</div>
    <p class="legend"><span>${esc(t('less'))}<i class="ramp"></i>${esc(t('more'))}</span><span><i class="key hol"></i>${esc(t('holiday'))}</span><span><i class="key void"></i>${esc(t('noData'))}</span></p>
  </section>
  <section class="card">
    ${head(t('standout'), t('standoutNote'), pills('out', [['others', t('others')], ['holidays', t('holidays')]], S.out, t('standout')))}
    ${all.length ? `<ul class="odd">${all.map(x => `<li><button type="button" data-act="cal" data-v="${x.day.i}">
      <span class="odd-d"><b>${dMed(x.day.t)}</b><small>${esc(x.day.holiday ? holidayName(x.day.holiday) : weekday(x.day.wd))}</small></span>
      <span class="odd-b" aria-hidden="true"><i class="${x.change < 0 ? 'neg' : 'pos'}" style="width:${(Math.abs(x.change) / most * 50).toFixed(1)}%"></i></span>
      <span class="odd-v"><b>${signed(x.change)}</b><small>${n0(x.v)}</small></span></button></li>`).join('')}</ul>` : `<p class="state">${esc(t('none'))}</p>`}
  </section>`;
}

/* ---------- data ---------- */
function table() {
  const ids = [...new Set(days.map(d => d.key.slice(0, 7)))].reverse(), cur = ids.includes(S.month) ? S.month : ids[0];
  const rows = days.filter(d => d.key.startsWith(cur)).reverse();
  const n = { frozen: 0, missing: 0, misdated: 0 };
  for (const d of days) if (d.status in n) n[d.status]++;
  const year = new Date().getFullYear();
  return `
  <h1>${esc(t('data'))}</h1>
  <section class="card">
    <div class="head"><h2>${esc(t('table'))}</h2>
      <select class="glass" data-act="month" aria-label="${esc(t('month'))}">${ids.map(i => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(monthName(+i.slice(5) - 1))} ${i.slice(0, 4)}</option>`).join('')}</select>
      <span class="grow"></span>
      <button type="button" class="btn dark" data-act="csv">${icon('down')}CSV</button>
      <a class="btn glass" href="data/ttc_passengers.json" download="tbilisi_transport_data.json">${icon('down')}JSON</a>
    </div>
    <div class="scroll" tabindex="0" role="region" aria-label="${esc(t('table'))}"><table>
      <thead><tr><th scope="col">${esc(t('date'))}</th>${LENSES.map(m => `<th scope="col"><span class="full">${esc(t(m))}</span><span class="short" aria-hidden="true">${esc(t(m + 'S'))}</span></th>`).join('')}</tr></thead>
      <tbody>${rows.map(d => `<tr class="${d.status === 'ok' ? '' : 'out'}"><th scope="row">${dShort(d.t)}<small>${esc(d.status !== 'ok' ? t(d.status) : d.holiday ? holidayName(d.holiday) : weekdayShort(d.wd))}</small></th>${LENSES.map(m => `<td>${n0(d[m])}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </section>
  ${head(t('method'))}
  <div class="grid two notes">
    <section class="card"><h3>${esc(t('mSource'))}</h3><p>${esc(t('mSourceT'))} <a href="https://ttc.com.ge" target="_blank" rel="noopener">ttc.com.ge</a></p></section>
    <section class="card"><h3>${esc(t('mCover'))}</h3><p>${esc(t('mCoverT'))}</p></section>
    <section class="card"><h3>${esc(t('mUsual'))}</h3><p>${esc(t('mUsualT'))}</p></section>
    <section class="card"><h3>${esc(t('mOut'))}</h3><p>${esc(t('mOutT', n))}</p></section>
    <section class="card cite"><h3>${esc(t('mCite'))}</h3><p>${esc(t('cite', year))}</p><button type="button" class="btn glass" data-act="copy" data-v="${esc(t('cite', year))}">${esc(t('copy'))}</button></section>
  </div>`;
}

/* ---------- the page ---------- */
function shell() {
  document.documentElement.lang = getLang();
  document.title = `${t('title')} · ${t(S.view)}`;
  $('skip').textContent = t('skip');
  $('brand').textContent = t('brand');
  $('tabs').setAttribute('aria-label', t('nav'));
  $('tabs').innerHTML = `<i class="thumb" aria-hidden="true"></i>` + VIEWS.map(v => `<a href="#${v}" data-act="view" data-v="${v}">${icon(v)}<span>${esc(t(v))}</span></a>`).join('');
  $('tools').innerHTML = `
    <button type="button" class="round" data-act="lang" lang="${getLang() === 'ka' ? 'en' : 'ka'}" aria-label="${esc(t('lang'))}">${esc(t('langShort'))}</button>
    <button type="button" class="round" data-act="theme" aria-label="${esc(t('theme'))}">${icon('theme')}</button>
    <div class="menu"><button type="button" class="round" data-act="share" aria-label="${esc(t('share'))}" aria-expanded="false">${icon('share')}</button>
      <div class="pop glass" id="pop" hidden>
        <button type="button" data-act="copy" data-v="link">${esc(t('copyLink'))}</button>
        <a data-share="https://www.facebook.com/sharer/sharer.php?u=" target="_blank" rel="noopener">Facebook</a>
        <a data-share="https://www.linkedin.com/sharing/share-offsite/?url=" target="_blank" rel="noopener">LinkedIn</a>
        <a data-share="mailto:?subject=${encodeURIComponent(t('title'))}&body=">${esc(t('email'))}</a>
      </div></div>`;
  $('foot').innerHTML = `<span>${esc(t('updated'))}: ${dLong(latest.t)}</span><span>© ${new Date().getFullYear()} <a href="https://zaxis.ge" target="_blank" rel="noopener">Z.axis</a></span>`;
}
function thumb() {   // the white pill slides to the open view
  const on = $('tabs').querySelector('[aria-current]'), pill = $('tabs').querySelector('.thumb');
  if (on && pill) { pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`; }
}
function render(fresh) {
  const main = $('main'), a = document.activeElement;
  // the same control keeps the focus after a redraw
  const again = main.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v && a.dataset.act !== 'step' ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : null;
  const label = a?.getAttribute?.('aria-label'), slid = [...main.querySelectorAll('.pills')].map(p => p.scrollLeft);
  hideTip();
  drawers = [];
  main.innerHTML = { overview, trends, patterns, data: table }[S.view]();
  main.className = fresh ? 'fresh' : '';
  document.title = `${t('title')} · ${t(S.view)}`;
  for (const l of $('tabs').querySelectorAll('a')) l.dataset.v === S.view ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current');
  thumb();
  drawAll();
  if (!fresh) main.querySelectorAll('.pills').forEach((p, i) => { p.scrollLeft = slid[i] || 0; });
  if (again) {
    const same = [...main.querySelectorAll(again)];
    (same.find(e => e.getAttribute('aria-label') === label) || same[0])?.focus({ preventScroll: true });
  }
}
function go(change, push = false) {
  const moved = change.view && change.view !== S.view;
  Object.assign(S, change);
  writeHash(push || moved);
  render(moved);
  if (moved) scrollTo(0, 0);
}

async function copy(btn, text) {
  try { await navigator.clipboard.writeText(text); } catch { return; }
  const was = btn.textContent;
  btn.textContent = t('copied');
  setTimeout(() => { btn.textContent = was; }, 1600);
}
function closePop() {
  const p = $('pop');
  if (p && !p.hidden) { p.hidden = true; p.previousElementSibling.setAttribute('aria-expanded', 'false'); }
}

const ACT = {
  view: v => go({ view: v }),
  step: v => go({ day: +v }),
  cal: v => go({ view: 'overview', day: +v }),
  open: v => go({ view: 'trends', mode: v }),
  fact: v => { if (v === 'avg') { setRange('r28'); go({ view: 'trends', mode: 'total' }); } else go({ view: 'patterns', mode: 'total' }); },
  mode: v => go({ mode: v }),
  range: v => { setRange(v); go({}); },
  gran: v => go({ gran: v }),
  year: v => go({ year: v }),
  out: v => go({ out: v }),
  lang: () => { setLang(getLang() === 'ka' ? 'en' : 'ka'); store.set('preferredLanguage', getLang()); shell(); render(); $('tools').querySelector('[data-act=lang]').focus(); },
  theme: () => { const d = document.documentElement.dataset; d.theme = d.theme === 'dark' ? 'light' : 'dark'; store.set('theme', d.theme); paintBar(); },
  share: async (v, btn) => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: t('title'), url: location.href }); } catch { /* closed */ } return; }
    const p = $('pop');
    p.hidden = !p.hidden;
    btn.setAttribute('aria-expanded', String(!p.hidden));
    p.querySelectorAll('[data-share]').forEach(a => { a.href = a.dataset.share + encodeURIComponent(location.href); });
  },
  copy: (v, btn) => copy(btn, v === 'link' ? location.href : v),
  csv: () => {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([toCSV(days)], { type: 'text/csv' }));
    a.href = url; a.download = 'tbilisi_transport_data.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
function paintBar() {
  document.querySelector('meta[name=theme-color]').content = document.documentElement.dataset.theme === 'dark' ? '#0e0f12' : '#f4f5f6';
}

document.addEventListener('click', e => {
  if (!e.target.closest('.menu')) closePop();
  if (!e.target.closest('.plot')) hideTip();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.type === 'date') { try { b.showPicker(); } catch { /* the browser opens its own */ } return; }
  if (b.tagName === 'SELECT' || (b.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey))) return;
  if (b.tagName === 'A') e.preventDefault();
  ACT[b.dataset.act]?.(b.dataset.v, b);
});
document.addEventListener('change', e => {
  const { act } = e.target.dataset, v = e.target.value;
  if (act === 'month') return go({ month: v });
  const i = days.findIndex(d => d.key === v);
  if (i < 0) return;
  if (act === 'day') go({ day: i });
  if (act === 'from' && i < S.to) go({ range: 'custom', from: i });
  if (act === 'to' && i > S.from) go({ range: 'custom', to: i });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); hideTip(); } });
addEventListener('scroll', hideTip, { passive: true });
addEventListener('popstate', () => { if (latest) { setRange('r91'); S.mode = 'total'; S.gran = 'day'; readHash(); render(true); } });

async function start() {
  const main = $('main'), saved = store.get('preferredLanguage');
  setLang(saved || 'ka');
  paintBar();
  main.innerHTML = `<p class="state" role="status">${esc(t('loading'))}</p>`;
  try {
    const r = await fetch('data/ttc_passengers.json');
    if (!r.ok) throw new Error(r.status);
    days = prepare(await r.json());
    latest = lastOk(days);
    if (!latest) throw new Error('no figures');
  } catch (err) {
    console.error(err);
    main.innerHTML = `<p class="state" role="alert">${esc(t('error'))}<br><button type="button" class="btn dark" id="retry">${esc(t('retry'))}</button></p>`;
    $('retry').onclick = start;
    return;
  }
  first = days[0];
  setRange('r91');
  readHash();
  shell();
  render(true);
  let w = 0;
  new ResizeObserver(() => { if (main.clientWidth !== w) { w = main.clientWidth; thumb(); drawAll(); } }).observe(main);
  document.fonts?.ready.then(thumb);
}
start();
