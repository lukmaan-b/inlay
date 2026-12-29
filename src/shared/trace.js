// Movement along an arrow. The arrow itself never changes. A lit line runs along it, closes around the outline it arrives at, and stays lit.
if (!InlayKit.trace) {
const K = InlayKit;
const { clamp, r: r1 } = K;
// The arrow itself never changes. A lit line runs along it, closes around the outline it arrives at, and stays lit.
const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const arc = K.arc = (cx, cy, rx, ry, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const q = a + ((b - a) * i) / n; return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)]; });
const H = Math.PI / 2;
// Closed outlines as points, clockwise
K.boxPts = (l, t, w, h, r = 6, b = r) => [...arc(l + r, t + r, r, r, 2 * H, 3 * H), ...arc(l + w - r, t + r, r, r, 3 * H, 4 * H), ...arc(l + w - b, t + h - b, b, b, 0, H), ...arc(l + b, t + h - b, b, b, H, 2 * H)];
K.ovalPts = (cx, cy, rx, ry = rx) => arc(cx, cy, rx, ry, 0, 4 * H, 40).slice(1);
K.canPts = (l, t, w, h) => [...arc(l + w / 2, t + 7, w / 2, 7, 2 * H, 4 * H, 24), ...arc(l + w / 2, t + h - 7, w / 2, 7, 0, 2 * H, 24)];
// The part `u` of an outline nearest to where the line came in, growing both ways until it closes.
K.ring = (P, [x, y], u = 1) => {
  if (u <= 0) return '';
  const S = [0], n = P.length;
  let best = Infinity, s0 = 0;
  P.forEach((a, i) => {
    const b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / q, 0, 1) : 0, far = Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y), len = Math.sqrt(q);
    if (far < best) { best = far; s0 = S[i] + len * k; }
    S.push(S[i] + len);
  });
  const L = S[n], at = (s) => { s = ((s % L) + L) % L; let i = 0; while (i < n - 1 && S[i + 1] < s) i++; const a = P[i], b = P[(i + 1) % n], k = (s - S[i]) / (S[i + 1] - S[i] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  let l = P;
  if (u < 1) {
    const a = s0 - (L * u) / 2, b = s0 + (L * u) / 2;
    l = [at(a)];
    for (let k = -1; k < 2; k++) for (let i = 0; i < n; i++) if (S[i] + k * L > a && S[i] + k * L < b) l.push(P[i]);
    l.push(at(b));
  }
  return `<path class="lit" d="M${l.map((p) => p.map(r1)).join('L')}${u < 1 ? '' : 'Z'}"/>`;
};
// The stretch from a to b (in px) of a path, keeping its dashes if it has them.
K.beam = (d, a, b, soft) => (b - a < 0.3 ? '' : `<path class="lit" d="${d}" stroke-dasharray="${K.dash(a, b, soft)}"/>`);
// hops: { d, len, rev, soft, tip: [x, y, angle], to: outline, in: [x, y], id }. Optional: stop, where the line ends; cap, a head of another kind; far, the tip of the arrow's own head when going back. t runs from 0 to the number of hops.
// `one` keeps only the last box lit. Returns what goes over the lines, what goes over the boxes, and how far each box is filled.
const around = (P) => P.reduce((n, a, i) => { const b = P[(i + 1) % P.length]; return n + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
K.trace = (hops, t, one) => {
  const at = Math.min(hops.length - 1, Math.floor(t)), fill = {};
  let on = '', over = '';
  hops.slice(0, at + 1).forEach((h, i) => {
    // the outline closes from both sides, so half of it is the distance left: the line keeps its speed at the box
    const u = i < at ? 1 : t - i, wrap = around(h.to) / 2, s = u >= 1 ? Infinity : K.ease(u) * (h.len + wrap), end = h.len - (h.tip ? h.stop ?? K.STOP : 0), head = Math.min(end, s);
    // an arrow or box that the route comes back to is cleared before it is drawn again
    const later = (same) => hops.slice(i + 1, at + 1).some(same);
    const back = (l) => l.some((q) => q.d === h.d && !q.rev !== !h.rev), used = back(hops.slice(0, i)), there = s >= end && h.tip, again = later((q) => q.d === h.d);
    // going back along an arrow, the line starts at its head and gets a head of its own, with the same gap before the box
    if (there && (h.rev || h.bare) && !h.cap) { const [x, y, a] = h.tip; on += `<path d="M${r1(x)},${r1(y)}L${r1(x - Math.cos(a) * 9)},${r1(y - Math.sin(a) * 9)}" style="stroke:${h.under || 'var(--bg)'}" stroke-width="6"/>`; }
    // a head that points against the only way travelled is at rest
    if (h.rev && h.far && !h.bare && !used) on += K.arrow(...h.far, 'rest');
    if (!again) on += h.rev ? K.beam(h.d, h.len - head, h.len - (h.bare ? 0 : used ? K.STOP : K.STOP + 4), h.soft) : K.beam(h.d, used || (h.bare && h.tip) ? K.STOP + 4 : 0, head, h.soft);
    // a route that went both ways keeps a lit head at each end
    if (there && (!again || back(hops.slice(i + 1, at + 1)))) on += h.cap || K.arrow(...h.tip, 'lit');
    if (later((q) => one || q.id === h.id)) return;
    over += K.ring(h.to, h.in, s === Infinity ? 1 : clamp((s - h.len) / wrap, 0, 1));
    fill[h.id] = part(u, 0.78, 1);
  });
  return [on, over, fill];
};
K.CSS += `
.lit{fill:none;stroke:var(--lit);stroke-width:4;stroke-linecap:butt;stroke-linejoin:round;pointer-events:none}
`;
}
