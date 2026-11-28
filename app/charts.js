// Canvas chart helpers for DealBeacon. No library: plain 2D canvas,
// device-pixel-ratio aware, values drawn on the chart so a screenshot stays
// readable. Deterministic given the same data.
export const PALETTE = ['#d8232a', '#101736', '#f5b301', '#0e7a3d', '#1a2350', '#a3121a'];

const lab = (d) => d.label ?? d.name ?? '';

function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.font = '12px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  return { ctx, w, h };
}

function niceMax(values) {
  const m = Math.max(...values.map(Math.abs), 1);
  const pow = Math.pow(10, Math.floor(Math.log10(m)));
  const n = m / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

// Vertical bars. data: [{label, value}], format: (v) => string.
export function barChart(canvas, data, opts = {}) {
  const { ctx, w, h } = setup(canvas);
  const fmt = opts.format || ((v) => String(v));
  const padL = 44, padR = 10, padT = 24, padB = 26;
  const min = 0;
  const max = opts.max !== undefined ? opts.max : niceMax(data.map((d) => d.value));
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  ctx.strokeStyle = '#e3ddcf';
  ctx.fillStyle = '#5b6072';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const y = padT + plotH * (1 - v / max);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillText(fmt(v), padL - 6, y + 4);
  }
  const bw = Math.min(56, (plotW / data.length) * 0.6);
  data.forEach((d, i) => {
    const x = padL + (plotW / data.length) * (i + 0.5) - bw / 2;
    const bh = plotH * (d.value / max);
    ctx.fillStyle = opts.color || PALETTE[i % PALETTE.length];
    ctx.fillRect(x, padT + plotH - bh, bw, bh);
    ctx.fillStyle = '#171a26';
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillText(fmt(d.value), x + bw / 2, padT + plotH - bh - 6);
    ctx.font = '12px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillStyle = '#5b6072';
    ctx.fillText(lab(d), x + bw / 2, h - 8);
  });
}

// Horizontal bars. data: [{label, value}], format: (v) => string.
export function hbarChart(canvas, data, opts = {}) {
  const { ctx, w, h } = setup(canvas);
  const fmt = opts.format || ((v) => String(v));
  const padL = 150, padR = 60, padT = 8, padB = 8;
  const max = opts.max !== undefined ? opts.max : niceMax(data.map((d) => d.value));
  const plotW = w - padL - padR;
  const rowH = (h - padT - padB) / data.length;
  const bh = Math.min(22, rowH * 0.55);
  data.forEach((d, i) => {
    const y = padT + rowH * i + (rowH - bh) / 2;
    ctx.fillStyle = '#171a26';
    ctx.textAlign = 'right';
    ctx.fillText(lab(d), padL - 8, y + bh / 2 + 4);
    ctx.fillStyle = opts.color || PALETTE[i % PALETTE.length];
    ctx.fillRect(padL, y, plotW * (d.value / max), bh);
    ctx.fillStyle = '#171a26';
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillText(fmt(d.value), padL + plotW * (d.value / max) + 6, y + bh / 2 + 4);
    ctx.font = '12px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  });
}
