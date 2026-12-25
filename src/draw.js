{
const K = InlayKit;
K.def('draw', class extends K.Base {
  static need = ['x', 'y', 'from'];
  static check(d) {
    if (d.x.length !== d.y.length) return `"x" has ${d.x.length} entries and "y" has ${d.y.length}.`;
    const i = d.x.findIndex((v) => String(v) === String(d.from));
    if (i < 0 || i > d.x.length - 2) return '"from" must be one of the x values, before the last. Everything after it is hidden until the reader has drawn it.';
  }
  static hint = 'The solid dots are your guess. Drag across them to draw the rest of the line.';
  init(d) { this.k = d.x.findIndex((v) => String(v) === String(d.from)); this.st.g = d.y.map((v, i) => (i <= this.k ? v : d.y[this.k])); const T = K.ticks(0, Math.max(...d.y) * 1.25, 5); this.lo = Math.min(0, ...d.y); this.hi = d.max ?? T.at(-1) + (T[1] - T[0]); this.rd = d.y.every(Number.isInteger) && this.hi > 20 ? Math.round : (v) => +v.toPrecision(3); }
  set(_, v, i) { if (this.st.done) return; this.st.g[+i] = v; this.st.drew = 1; }
  move(n, x, y, i, ph) {
    if (this.st.done) return;
    const { X, l, W, top, H } = this.G, N = this._d.x.length - 1, v = K.clamp(this.lo + (1 - (y - top) / H) * (this.hi - this.lo), this.lo, this.hi), j = K.clamp(Math.round(((x - l) / W) * N), this.k + 1, N), p = ph === 'start' ? j : this.last?.[0] ?? j, pv = ph === 'start' ? v : this.last?.[1] ?? v;
    for (let q = Math.min(p, j); q <= Math.max(p, j); q++) this.st.g[q] = p === j ? v : pv + ((v - pv) * (q - p)) / (j - p);
    this.last = [j, v];
    this.st.drew = 1;
  }
  drop() { this.last = null; }
  act(n) { if (n === 'show') { this.st.done = 1; this.emit({ guess: this.st.g.slice(this.k + 1) }); } else { this.init(this._d); this.st.done = this.st.drew = 0; this._a = {}; } }
  view(d, w) {
    const { g, done, drew } = this.st, u = d.unit || '', N = d.x.length - 1, k = this.k, pre = /^[£$€%]/.test(u) ? u : '', T = K.ticks(this.lo, this.hi, 5), l = Math.max(...T.map((t) => this.tw(K.fmt(t, pre, 1), 13))) + 10, ew = 64, W = w - l - ew, top = 28, H = Math.min(320, Math.max(220, w * 0.45)), X = (i) => l + (i / N) * W, Y = (v) => top + (1 - (v - this.lo) / (this.hi - this.lo)) * H;
    this.G = { X, l, W, top, H };
    let s = K.rect(X(k), top, X(N) - X(k), H, 'var(--panel)', { r: 0 });
    for (const t of T) s += K.line(l, Y(t), l + W, Y(t), t ? 'line' : 'gray') + K.T(l - 8, Y(t), K.fmt(t, pre, 1), { a: 'end', z: 13, c: 'dim' });
    const ev = Math.ceil((Math.max(...d.x.map((x) => this.tw(String(x), 13))) + 14) / (W / N));
    d.x.forEach((x, i) => { if ((N - i) % ev === 0) s += K.T(X(i), top + H + 16, String(x), { a: 'middle', z: 13, c: 'dim' }); });
    s += K.T(0, 8, (d.label || '') + (u && !pre ? ` (${u})` : ''), { z: 13, c: 'dim' });
    const P = (a, f, t) => a.slice(f, t + 1).map((v, i) => `${i ? 'L' : 'M'}${K.r(X(f + i))},${K.r(Y(v))}`).join('');
    const p = this.a('r', done ? 1 : 0, K.DRAW, 0), upto = X(k) + (X(N) - X(k)) * p, id = 'r' + Math.round(w);
    s += `<clipPath id="${id}"><rect x="0" y="0" width="${K.r(done || p ? upto + 6 : X(k) + 6)}" height="${top + H + 10}"/></clipPath>`;
    if (!done) s += `<rect class="track" data-track="g" x="${K.r(X(k) + W / N / 2)}" y="${top}" width="${K.r(X(N) - X(k) - W / N / 2 + 16)}" height="${H}" fill="transparent" style="touch-action:none;cursor:crosshair"/>`;
    s += `<path d="${P(g, k, N)}" fill="none" style="stroke:var(--ink)" stroke-width="3" stroke-dasharray="${done ? '7 5' : ''}"/>`;
    s += `<g clip-path="url(#${id})"><path d="${P(d.y, 0, N)}" fill="none" style="stroke:var(--blue)" stroke-width="3" stroke-linejoin="round"/>${d.y.map((v, i) => `<circle cx="${K.r(X(i))}" cy="${K.r(Y(v))}" r="4" style="fill:var(--blue)"/>`).join('')}</g>`;
    if (!done) for (let i = k + 1; i <= N; i++) s += K.knob('g', X(i), Y(g[i]), { arg: i, v: g[i], min: this.lo, max: this.hi, step: (this.hi - this.lo) / 40, label: String(d.x[i]), text: K.fmt(+g[i].toPrecision(3), u), r: N - k > 14 ? 5 : 7 });
    const f = (v) => K.fmt(this.rd(v), pre, 1), ya = Y(d.y[N]), yg = Y(g[N]), near = Math.abs(ya - yg) < 18, up = ya <= yg ? -1 : 1;
    s += K.T(X(k) - 6, Y(d.y[k]) - 16, f(d.y[k]), { a: 'end', w: 800, halo: 1 });
    s += K.T(X(N) + 12, near && done ? (ya + yg) / 2 - up * 9 : yg, f(g[N]), { w: 600, c: done ? 'dim' : 'ink' });
    if (p > 0.98) s += K.T(X(N) + 12, near ? (ya + yg) / 2 + up * 9 : ya, f(d.y[N]), { w: 800 });
    return K.svg(w, top + H + 26, s, d.title || 'Draw the line') + `<div class="row" style="margin-top:12px">${done ? '<button data-act="again">Draw again</button>' : `<button class="${drew ? 'p' : ''}" data-act="show">${drew ? 'Show the real line' : 'Skip to the real line'}</button>`}</div><div aria-live="polite" style="margin-top:10px;visibility:${done && p === 1 ? 'visible' : 'hidden'}">${drew ? `For ${K.esc(String(d.x[N]))} you drew <b>${K.fmt(this.rd(g[N]), u, 1)}</b>. The real figure is <b>${K.fmt(d.y[N], u, 1)}</b>. ` : `The figure for ${K.esc(String(d.x[N]))} is <b>${K.fmt(d.y[N], u, 1)}</b>. `}${K.rich(d.text || '')}</div>`;
  }
});
}
