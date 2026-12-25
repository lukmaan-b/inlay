{
const K = InlayKit;
K.def('cycle', class extends K.Base {
  static need = ['stages'];
  static loop = true;
  static max = 640;
  static check(d) { if (d.stages.length < 2) return '"stages" needs at least two.'; }
  static hint = 'Drag the dot round, or press Next.';
  init(d) { this.S = d.stages.map((s) => (typeof s === 'string' ? { label: s } : s)); }
  count() { return this.S?.length || 0; }
  texts() { return this.S.some((s) => s.text) ? this.S.map((s) => `**${s.label}.** ${s.text || ''}`) : this.S.map(() => ''); }
  act(_, i) { this.step = +i; }
  set(_, v) { this.step = v; }
  move(_, x, y) {
    const { cx, cy, n } = this.G, t = Math.atan2(y - cy, x - cx) + Math.PI / 2;
    this.st.t = t;
    this.step = Math.round((t / (2 * Math.PI)) * n);
    this.st.by = this.visit; // moved by hand, so nothing needs to be shown moving
  }
  drop() { this.st.t = null; }
  view(d, w) {
    const S = this.S, n = S.length, W = Math.min(w, 560), side = W < 420 ? 92 : 128, labs = S.map((s) => this.wrap(s.label, side - 14, 14, 700)), wide = Math.max(...labs.flat().map((l) => this.tw(l, 14, 800))), R = Math.max(60, Math.min(120, W / 2 - wide - 22)), cx = W / 2, cy = R + 44, i = this.step;
    this.G = { cx, cy, n };
    // go the short way round, one arrow at a time
    const from = this.from ?? i, f = (i - from + n) % n, back = f > n / 2, M = back ? n - f : f, still = !this.visit || !M || this.st.by === this.visit;
    const p = still ? M : this.a('p' + this.visit, M, K.HOP * M, 0, true), here = this.st.t ?? ((p < M - 0.5 ? from : i) / n) * 2 * Math.PI, A = [];
    const at = (a, r) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    let s = '';
    S.forEach((q, j) => {
      const a0 = ((j + 0.5) / n) * 2 * Math.PI, gap = 15 / R, a = (j / n) * 2 * Math.PI + gap * 1.2, b = ((j + 1) / n) * 2 * Math.PI - gap * 1.6, [x0, y0] = at(a, R), [x1, y1] = at(b, R);
      A[j] = { d: `M${K.r(x0)},${K.r(y0)}A${R},${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${K.r(x1)},${K.r(y1)}`, len: (b - a) * R, tip: [...at(b + 0.02, R), b + 0.02] };
      s += `<path d="${A[j].d}" fill="none" style="stroke:var(--rest)" stroke-width="2.4"/>` + K.arrow(...at(b + 0.02, R), b + 0.02, 'rest');
    });
    const dot = (j) => K.ovalPts(...at((j / n) * 2 * Math.PI, R), 13), hops = Array.from({ length: M }, (_, k) => { const a = (from + (back ? -k : k) + n) % n, b = (a + (back ? n - 1 : 1)) % n, e = A[back ? b : a], mid = at(((back ? b : a) + 0.5) / n * 2 * Math.PI, R); return { ...e, rev: back, id: b, to: dot(b), in: mid }; }), run = this.st.t != null ? ['', '', {}] : M ? K.trace(hops, p, true) : ['', K.ring(dot(i), [cx, cy]), { [i]: 1 }];
    s += `<g>${run[0]}</g>`;
    S.forEach((q, j) => {
      const a = (j / n) * 2 * Math.PI, [x, y] = at(a, R), tw = Math.max(...labs[j].map((l) => this.tw(l, 14, 800))), sn = Math.sin(a), ly = at(a, R + 24)[1], lx = Math.abs(sn) < 0.3 ? at(a, R + 24)[0] : sn > 0 ? Math.min(at(a, R + 24)[0], W - tw) : Math.max(at(a, R + 24)[0], tw), on = j === i, c = q.color || 'ink', sx = Math.sin(a), an = Math.abs(sx) < 0.3 ? 'middle' : sx > 0 ? 'start' : 'end', dy = Math.abs(sx) < 0.3 ? (Math.cos(a) > 0 ? -1 : 1) * (labs[j].length * 8 + (on ? 2 : 0)) : 0;
      s += `<g key="s${j}" ${K.btn('s', j, q.label, { on })}><circle cx="${K.r(x)}" cy="${K.r(y)}" r="13" style="fill:${K.act(run[2][j] || 0, q.color ? K.tint(c, 60) : 'var(--box)')}"/>${K.T(lx, ly + dy, labs[j], { a: an, w: on ? 800 : 700, lh: 17, c: on ? 'ink' : 'dim' })}</g>`;
    });
    if (d.center) s += K.T(cx, cy, this.wrap(d.center, R * 1.3, 15, 700), { a: 'middle', z: 15, w: 700 });
    const [kx, ky] = at(here, R), o = this.st.t != null || p >= M ? 1 : 0;
    s += `<g>${run[1]}</g><g opacity="${o}">` + K.knob('t', kx, ky, { v: i, min: -1, max: n, step: 1, label: 'Stage', text: S[i].label }) + '</g>';
    return K.svg(W, cy + R + 48, s, d.title || 'Cycle');
  }
});
}
