// One small SVG chart: columns or lines on a day/week/month band scale. Returns a string, so it can be checked in Node.

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = v => Math.round(v * 10) / 10;

export function niceScale(max, count = 4) {
  if (!(max > 0)) return { max: 1, ticks: [0] };
  const raw = max / count, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw * 0.999);
  const ticks = [];
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(v);
  return { max: ticks[ticks.length - 1], ticks };
}

function linePath(pts) {   // straight segments, broken where there is no figure
  let d = '', open = false;
  for (const p of pts) {
    if (!p) { open = false; continue; }
    d += `${open ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`;
    open = true;
  }
  return d;
}
function areaPath(pts, base) {
  let d = '', run = [];
  const close = () => {
    if (run.length > 1) d += `M${r1(run[0][0])} ${r1(base)}` + run.map(p => `L${r1(p[0])} ${r1(p[1])}`).join('') + `L${r1(run[run.length - 1][0])} ${r1(base)}Z`;
    run = [];
  };
  for (const p of pts) p ? run.push(p) : close();
  close();
  return d;
}
const lonely = pts => pts.filter((p, i) => p && !pts[i - 1] && !pts[i + 1]);

/* o: { w, h, n, kind: 'cols' | 'lines', color,
        cols: [{ v, dim, sel }] | lines: [{ v: [], color, width, faint, area, end }],
        shade: [i], gaps: [{ from, to }], gapText, ticks: [{ i, text }], fmt, marks: [{ i, text }], dots: [i], label, small } */
export function chart(o) {
  const left = 54, right = 10, top = o.marks ? 24 : 12, bottom = 24;
  const pw = Math.max(10, o.w - left - right), ph = o.h - top - bottom, base = top + ph, band = pw / o.n;
  const all = o.kind === 'cols' ? o.cols.map(c => c.v) : o.lines.flatMap(l => l.v);
  const scale = niceScale(Math.max(0, ...all.filter(v => v !== null)), o.small ? 2 : 4);
  const x = i => left + band * (i + 0.5), y = v => base - v / scale.max * ph;
  let s = '';

  for (const i of o.shade || []) s += `<rect class="c-shade" x="${r1(left + band * i)}" y="${top}" width="${r1(band)}" height="${ph}"/>`;
  for (const v of scale.ticks) {
    s += `<line class="${v ? 'c-grid' : 'c-base'}" x1="${left}" x2="${o.w - right}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>`;
    s += `<text class="c-tick" x="${left - 8}" y="${r1(y(v) + 4)}" text-anchor="end">${esc(o.fmt(v))}</text>`;
  }
  for (const g of o.gaps || []) {
    const gx = left + band * g.from, gw = band * (g.to - g.from + 1);
    s += `<rect class="c-gap" x="${r1(gx)}" y="${top}" width="${r1(gw)}" height="${ph}"/>`;
    if (gw > (o.gapText || '').length * 7 + 12) s += `<text class="c-tick" x="${r1(gx + gw / 2)}" y="${r1(top + ph / 2)}" text-anchor="middle">${esc(o.gapText)}</text>`;
  }

  if (o.kind === 'cols') {
    const bw = Math.min(24, Math.max(1, band - 2));
    o.cols.forEach((c, i) => {
      if (c.v === null) return;
      const h = Math.max(1, base - y(c.v)), r = Math.min(4, bw / 2, h), bx = x(i) - bw / 2, by = base - h;
      s += `<path class="c-col${c.dim ? ' dim' : ''}${c.sel ? ' sel' : ''}" data-i="${i}" fill="${o.color}" d="M${r1(bx)} ${r1(base)}V${r1(by + r)}Q${r1(bx)} ${r1(by)} ${r1(bx + r)} ${r1(by)}H${r1(bx + bw - r)}Q${r1(bx + bw)} ${r1(by)} ${r1(bx + bw)} ${r1(by + r)}V${r1(base)}Z"/>`;
    });
  } else {
    for (const l of o.lines) {
      const pts = l.v.map((v, i) => (v === null ? null : [x(i), y(v)]));
      if (l.area) s += `<path class="c-area" fill="${l.color}" d="${areaPath(pts, base)}"/>`;
      s += `<path class="c-line${l.faint ? ' faint' : ''}" stroke="${l.color}" stroke-width="${l.width || 2}" d="${linePath(pts)}"/>`;
      for (const p of lonely(pts)) s += `<circle class="${l.faint ? 'faint' : ''}" cx="${r1(p[0])}" cy="${r1(p[1])}" r="${l.faint ? 1.5 : 3}" fill="${l.color}"/>`;
      const e = l.end ? pts.findLastIndex(Boolean) : -1;
      if (e >= 0) s += `<circle class="c-end" cx="${r1(pts[e][0])}" cy="${r1(pts[e][1])}" r="4" fill="${l.color}"/>`;
    }
  }
  for (const i of o.dots || []) s += `<circle class="c-holiday" cx="${r1(x(i))}" cy="${r1(base - 5)}" r="2.5"/>`;

  // a label near either edge turns inwards instead of being cut
  const text = (cls, i, ty, str) => {
    const half = str.length * 3.6, cx = x(i);
    const [a, tx] = cx + half > o.w ? ['end', o.w - 2] : cx - half < 0 ? ['start', 2] : ['middle', cx];
    return `<text class="${cls}" x="${r1(tx)}" y="${r1(ty)}" text-anchor="${a}">${esc(str)}</text>`;
  };
  for (const m of o.marks || []) {
    const v = o.kind === 'cols' ? o.cols[m.i].v : o.lines[0].v[m.i];
    if (v !== null) s += text('c-mark', m.i, y(v) - 7, m.text);
  }
  for (const k of o.ticks || []) s += text('c-tick', k.i, o.h - 6, k.text);
  s += `<line class="c-cross" y1="${top}" y2="${base}" x1="0" x2="0"/>`;
  return `<svg class="chart" viewBox="0 0 ${o.w} ${o.h}" width="${o.w}" height="${o.h}" tabindex="0" role="application" aria-label="${esc(o.label || '')}" data-left="${left}" data-band="${band}" data-n="${o.n}" data-kind="${o.kind}">${s}</svg>`;
}

export function spark(v, color, w = 120, h = 34) {
  const ok = v.filter(a => a !== null), max = Math.max(1, ...ok), min = Math.min(...ok, max) * 0.8;
  const pts = v.map((a, i) => (a === null ? null : [4 + i / Math.max(1, v.length - 1) * (w - 8), h - 4 - (a - min) / (max - min || 1) * (h - 8)]));
  const last = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="c-line" stroke="${color}" d="${linePath(pts)}"/>${last ? `<circle cx="${r1(last[0])}" cy="${r1(last[1])}" r="3" fill="${color}"/>` : ''}</svg>`;
}
