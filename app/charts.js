// Hearthbook — charts. Hand-rolled SVG (no library, no network): a grouped
// bar chart for the monthly flow and a donut for where the money went.
// Both return SVG element strings; the views drop them into a .chart card.

const NS = 'http://www.w3.org/2000/svg';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Compact axis label: 1250 -> '1,250', 5000 -> '5k' (kept short for the bars). */
function shortMoney(v) {
  if (v >= 1000) {
    const k = v / 1000;
    return (Number.isInteger(k) ? k : k.toFixed(1)) + 'k';
  }
  return String(Math.round(v));
}

/**
 * Grouped bars: one group per label, one bar per series.
 * series: [{ name, color, values: [] }] — same length as labels.
 */
export function groupedBars({ labels, series, height = 230 }) {
  const W = 560, H = height;
  const m = { l: 52, r: 10, t: 20, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const maxV = Math.max(1, ...series.flatMap((s) => s.values));
  const step = niceStep(maxV);
  const yMax = Math.ceil(maxV / step) * step;
  const y = (v) => m.t + ih - (v / yMax) * ih;

  const groups = labels.length;
  const groupW = iw / groups;
  const barW = Math.min(30, (groupW - 14) / series.length);
  const innerW = barW * series.length + 6 * (series.length - 1);

  let s = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income and expenses by month">`;

  // grid + y labels
  for (let v = 0; v <= yMax + 0.001; v += step) {
    const yy = y(v);
    s += `<line class="grid-line" x1="${m.l}" y1="${yy}" x2="${W - m.r}" y2="${yy}"/>`;
    s += `<text class="axis-text" x="${m.l - 8}" y="${yy + 3.5}" text-anchor="end">${esc(shortMoney(v))}</text>`;
  }

  labels.forEach((label, gi) => {
    const gx = m.l + gi * groupW;
    const x0 = gx + (groupW - innerW) / 2;
    series.forEach((sr, si) => {
      const v = sr.values[gi] || 0;
      const x = x0 + si * (barW + 6);
      const yy = y(v);
      const h = Math.max(0, m.t + ih - yy);
      s += `<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="3.5" fill="${sr.color}"/>`;
      if (v > 0) s += `<text class="val-text" x="${(x + barW / 2).toFixed(1)}" y="${(yy - 5).toFixed(1)}" text-anchor="middle">${esc(shortMoney(v))}</text>`;
    });
    s += `<text class="axis-text" x="${(gx + groupW / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(label)}</text>`;
  });

  s += '</svg>';
  return s;
}

/** Round a chart step to 1/2/5 x 10^n so the grid reads cleanly. */
function niceStep(maxV) {
  const raw = maxV / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  for (const f of [1, 2, 2.5, 5, 10]) if (f * mag >= raw) return f * mag;
  return 10 * mag;
}

/**
 * Donut: items [{ label, value, color }] — the whole spent, sliced.
 * value in the centre shows total; the legend is drawn by the view.
 */
export function donut({ items, size = 210, thickness = 30, centerLabel = 'spent' }) {
  const W = size, H = size;
  const cx = W / 2, cy = H / 2;
  const r1 = size / 2 - 4;
  const r0 = r1 - thickness;
  const total = items.reduce((s, it) => s + it.value, 0) || 1;
  const gap = 0.028;
  let a = -Math.PI / 2;

  let s = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spending by category">`;
  for (const it of items) {
    if (it.value <= 0) continue;
    let span = (it.value / total) * Math.PI * 2;
    if (span >= Math.PI * 2 - gap) span = Math.PI * 2 - gap; // single slice: leave a notch, not a broken arc
    const a0 = a + gap / 2;
    const a1 = a + Math.min(span, Math.PI * 2 - gap) - gap / 2;
    s += arcPath(cx, cy, r0, r1, a0, a1, it.color);
    a += span;
  }
  s += `<text class="center-total" x="${cx}" y="${cy - 2}" text-anchor="middle">${esc(centerLabel)}</text>`;
  s += `<text class="center-label" x="${cx}" y="${cy + 16}" text-anchor="middle">BY CATEGORY</text>`;
  s += '</svg>';
  return s;
}

/** One donut slice: outer arc forward, inner arc back. */
function arcPath(cx, cy, r0, r1, a0, a1, fill) {
  const p = (r, a) => [(cx + r * Math.cos(a)).toFixed(2), (cy + r * Math.sin(a)).toFixed(2)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(r1, a0);
  const [x1, y1] = p(r1, a1);
  const [x2, y2] = p(r0, a1);
  const [x3, y3] = p(r0, a0);
  return `<path d="M${x0} ${y0} A${r1} ${r1} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${large} 0 ${x3} ${y3} Z" fill="${fill}"/>`;
}

/** Legend rows for the donut: dot, name, value, share. */
export function legendRows(items, total, money) {
  const rows = [];
  for (const it of items) {
    const share = total ? (it.value / total) * 100 : 0;
    const shareText = share < 0.05 ? '<0.1' : share >= 9.95 ? share.toFixed(0) : share.toFixed(1);
    rows.push(
      `<div class="legend-row">
        <span class="dot" style="background:${it.color}"></span>
        <span class="l-name">${esc(it.label)}</span>
        <span class="l-val">${money(it.value)}</span>
        <span class="l-pct">${shareText}%</span>
      </div>`,
    );
  }
  return rows.join('');
}
