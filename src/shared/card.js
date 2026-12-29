// Cards with rows, and a smooth line through points.
if (!InlayKit.card) {
const K = InlayKit;
// A box with a coloured heading and rows under it, for tables and classes. rows: [html drawn at (left, middle, right), marked]
K.cardTop = (sub) => (sub ? 46 : 32);
K.cardH = (n, sub) => K.cardTop(sub) + (n ? n * 22 + 12 : 0);
K.cardY = (p, i, sub) => p.y - p.h / 2 + K.cardTop(sub) + 6 + (i + 0.5) * 22;
K.card = (p, { title, sub, hue, rows, act = 0, base }) => {
  const l = p.x - p.w / 2, t = p.y - p.h / 2, r = l + p.w, hh = K.cardTop(sub);
  return K.rect(l, t, p.w, p.h, K.act(act, base || undefined), { r: 9 }) + `<path d="M${l},${t + hh - (rows.length ? 0 : 9)}V${t + 9}a9,9 0 0 1 9,-9H${r - 9}a9,9 0 0 1 9,9${rows.length ? `V${t + hh}` : `V${t + hh - 9}a9,9 0 0 1 -9,9H${l + 9}a9,9 0 0 1 -9,-9`}Z" style="fill:${K.tint(hue, 45)}"/>` + (sub ? K.T(l + 12, t + 14, sub, { z: 13 }) : '') + K.T(l + 12, t + (sub ? 31 : 16), title, { w: 800 }) + rows.map(([draw, on], i) => { const y = K.cardY(p, i, sub); return (on ? K.rect(l + 5, y - 11, p.w - 10, 22, 'color-mix(in srgb,var(--lit) 34%,var(--bg))') : '') + draw(l + 12, y, r - 12); }).join('');
};
// A path through points, level at both ends, and its length
K.curve = (p) => {
  // the last stretch is level, so that the arrowhead sits straight on it
  const [y, z] = p.slice(-2), f = Math.sign(z[0] - y[0]);
  if (Math.abs(z[0] - y[0]) > 44) p = [...p.slice(0, -1), [z[0] - f * 22, z[1]], z];
  let d = `M${p[0].map(K.r)}`, len = 0;
  for (let j = 1; j < p.length; j++) {
    const [a, b] = [p[j - 1], p[j]], m = (a[0] + b[0]) / 2;
    d += `C${[m, a[1], m, b[1], ...b].map(K.r)}`;
    for (let i = 1, q = a; i <= 16; i++) { const t = i / 16, u = 1 - t, n = [u ** 3 * a[0] + 3 * u * t * m + t ** 3 * b[0], (u ** 3 + 3 * u * u * t) * a[1] + (t ** 3 + 3 * u * t * t) * b[1]]; len += Math.hypot(n[0] - q[0], n[1] - q[1]); q = n; }
  }
  return { d, len };
};
}
