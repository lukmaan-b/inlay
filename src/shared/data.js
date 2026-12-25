// Amounts: units, axis ticks, repeatable random numbers.
if (!InlayKit.fmt) {
const K = InlayKit;
const { clamp } = K;
K.snap = (v, min, max, step) => clamp(+(min + Math.round((v - min) / step) * step).toFixed(10), min, max);
K.fmt = (v, unit = '', big) => {
  let n = K.num(v, big);
  if (!unit) return n;
  if (/^[£$€]$/.test(unit) && v % 1 && Math.abs(v) < 1000) n = v.toFixed(2);
  if (/^[£$€¥]$/.test(unit)) return (v < 0 ? '−' : '') + unit + n.replace('-', '');
  return n + (/^[%°]/.test(unit) ? unit : ' ' + unit);
};
K.ticks = (lo, hi, n = 5) => {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw));
  const s = [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= raw * 0.999);
  const out = [];
  for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(+v.toPrecision(12));
  return out;
};
K.rng = (seed = 1) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
K.pairs = (o) => (Array.isArray(o) ? o : Object.entries(o || {}));
}
