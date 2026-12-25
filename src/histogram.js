{
const K = InlayKit;
K.def('histogram', class extends K.Base {
  static check(d) {
    if (d.sim) { if (!['normal', 'lognormal', 'uniform'].includes(d.sim.shape)) return '"sim.shape" must be normal, lognormal or uniform.'; if (!(d.sim.mean != null && d.sim.sd > 0)) return '"sim" needs "mean" and "sd".'; } else if (!Array.isArray(d.values) || d.values.length < 2) return 'Give "values", a list of numbers, or "sim" {"shape","mean","sd","n"}.';
  }
  static hint = 'Drag the line to see how much falls on each side of it.';
  init(d) {
    if (d.sim) {
      const { shape, mean, sd, n = 2000, seed = 7 } = d.sim, R = K.rng(seed), z = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), s2 = Math.log(1 + (sd / mean) ** 2);
      this.V = Array.from({ length: n }, () => (shape === 'normal' ? mean + sd * z() : shape === 'uniform' ? mean + sd * Math.sqrt(12) * (R() - 0.5) : Math.exp(Math.log(mean) - s2 / 2 + Math.sqrt(s2) * z())));
    } else this.V = [...d.values];
    this.V.sort((a, b) => a - b);
    this.mean = this.V.reduce((a, b) => a + b, 0) / this.V.length;
    const T = K.ticks(this.V[0], this.V.at(-1), d.bins || Math.min(40, Math.max(8, Math.sqrt(this.V.length)))), sz = T[1] - T[0];
    this.sz = sz;
    this.lo = Math.floor(this.V[0] / sz + 1e-9) * sz;
    this.B = [];
    for (const v of this.V) { const i = Math.floor((v - this.lo) / sz + 1e-9); this.B[i] = (this.B[i] || 0) + 1; }
    this.hi = this.lo + this.B.length * sz;
    this.st.v = d.at ?? this.q(0.5);
  }
  q(p) { const V = this.V; if (p === 'mean') return this.mean; const k = (V.length - 1) * p, i = Math.floor(k); return V[i] + ((V[i + 1] ?? V[i]) - V[i]) * (k - i); }
  set(_, v) { this.st.v = v; this.st.k = null; this.emit({ at: v }); }
  act(_, k) { this.set(0, k === 'mean' ? this.mean : this.q(+k)); this.st.k = k; }
  move(_, x) { this.set(0, K.clamp(this.lo + (x / this.w) * (this.hi - this.lo), this.lo, this.hi)); }
  view(d, w) {
    const { lo, hi, sz, B, V } = this, u = d.unit || '', H = 210, top = 46, X = (v) => ((v - lo) / (hi - lo)) * w, max = Math.max(...B.filter(Boolean)), v = this.a('v', this.st.v, this._drag ? 0 : K.MOVE), x = X(v), below = V.filter((q) => q <= this.st.v).length / V.length, f = (q) => K.fmt(+q.toPrecision(3), u), pc = (p) => K.num(+(p * 100).toFixed(p > 0.99 || p < 0.01 ? 1 : 0)) + '%';
    let s = '<g>', c = '';
    for (let i = 0; i < B.length; i++) { const h = ((B[i] || 0) / max) * (H - top), x0 = X(lo + i * sz), x1 = X(lo + (i + 1) * sz), one = (a, b, col) => (b > a ? K.rect(a + 0.75, H - h, b - a - 1.5, h, col, { r: 0 }) : ''); if (h) s += one(x0, Math.min(x1, x), 'var(--blue)') + one(Math.max(x0, x), x1, K.tint('orange', 80)); }
    s += '</g>' + K.line(0, H, w, H, 'gray', 1);
    for (const t of K.ticks(lo, hi, w < 460 ? 4 : 8)) if (X(t) > 12 && X(t) < w - 14) s += K.line(X(t), H, X(t), H + 5, 'gray') + K.T(X(t), H + 16, K.num(t, 1), { a: 'middle', z: 13, c: 'dim' });
    if (d.x || u) s += K.T(w, H + 36, d.x || u, { a: 'end', z: 13, c: 'dim' });
    s += `<rect class="track" data-track="v" x="0" y="0" width="${w}" height="${H}" fill="transparent"/>` + K.line(x, 16, x, H, 'ink', 2.4) + K.knob('v', x, 14, { v: this.st.v, min: lo, max: hi, step: sz / 2, label: 'Cut-off', text: f(this.st.v) });
    const right = x > w - 90;
    s += K.T(x + (right ? -16 : 16), 13, f(this.st.v), { w: 800, a: right ? 'end' : 'start', halo: 1 });
    return K.svg(w, H + 44, s, d.title || 'Distribution') + `<div aria-live="polite" class="row" style="gap:4px 20px"><span class="cw" style="--c:var(--blue)">${pc(below)} at or below ${f(this.st.v)}</span><span class="cw" style="--c:${K.tint('orange', 80)}">${pc(1 - below)} above</span></div><div class="row" style="margin-top:12px">${[['mean', 'Mean'], ['0.5', 'Median (p50)'], ['0.95', 'p95'], ['0.99', 'p99']].map(([k, t]) => `<button class="pk" data-act="q" data-arg="${k}" aria-pressed="${this.st.k === k}">${t}: ${f(this.q(k === 'mean' ? k : +k))}</button>`).join('')}</div>${d.sim ? `<div class="n">Simulated data: ${K.num(V.length)} values.</div>` : ''}`;
  }
});
}
