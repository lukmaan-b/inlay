{
const K = InlayKit;
K.def('plot', class extends K.Base {
  static need = ['x', 'lines'];
  static check(d) {
    if (typeof d.x.min !== 'number' || typeof d.x.max !== 'number') return '"x" needs "min" and "max".';
    const ok = ['x', ...Object.keys(d.params || {})];
    for (const l of d.lines) {
      if (!l.expr && !l.data) return `The line "${l.label}" needs "expr" or "data".`;
      if (l.expr) for (const v of K.expr(l.expr).vars) if (!ok.includes(v)) return `"${v}" in "${l.expr}" is not x or one of the params.`;
    }
  }
  static hint = (d) => (d.params ? 'Move the sliders to change the lines. Drag the dot to read values.' : 'Drag the dot to read values.');
  init(d) {
    this.P = Object.fromEntries(Object.entries(d.params || {}).map(([k, p]) => [k, { label: k, step: (p.max - p.min) / 100, ...p, value: p.value ?? p.min }]));
    this.st = { x: d.at ?? d.x.min + (d.x.max - d.x.min) * 0.6, p: Object.fromEntries(Object.entries(this.P).map(([k, p]) => [k, p.value])) };
    this.p0 = { ...this.st.p };
    this.F = d.lines.map((l) => {
      if (l.expr) { const f = K.expr(l.expr); return (x, p) => f({ ...p, x }); }
      const D = [...l.data].sort((a, b) => a[0] - b[0]);
      return (x) => { if (x < D[0][0] - 1e-9 || x > D.at(-1)[0] + 1e-9) return NaN; let i = D.findIndex((q) => q[0] >= x - 1e-9); if (i <= 0) return D[0][1]; const [a, b] = [D[i - 1], D[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
    });
    // One fixed y range that covers every setting of the sliders, so a change in the line is a change in the value.
    let lo = Infinity, hi = -Infinity;
    const ks = Object.keys(this.P).slice(0, 5), combos = ks.reduce((L, k) => L.flatMap((c) => [this.P[k].min, this.P[k].value, this.P[k].max].map((v) => ({ ...c, [k]: v }))), [{ ...this.p0 }]);
    for (const c of combos) for (const f of this.F) for (let i = 0; i <= 40; i++) { const y = f(d.x.min + ((d.x.max - d.x.min) * i) / 40, c); if (Number.isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    lo = d.y?.min ?? Math.min(0, lo); hi = d.y?.max ?? hi;
    const T = K.ticks(lo, hi, 5), s = T[1] - T[0] || 1;
    this.y0 = d.y?.min ?? Math.floor(lo / s + 1e-9) * s; this.y1 = d.y?.max ?? Math.ceil(hi / s - 1e-9) * s;
  }
  set(n, v, k) { if (n === 'x') this.st.x = v; else this.st.p[k] = v; this.emit({ x: this.st.x, ...this.st.p }); }
  move(_, x) { const { l, W } = this.G, X = this._d.x, s = X.step; let v = X.min + ((x - l) / W) * (X.max - X.min); if (s) v = K.snap(v, X.min, X.max, s); this.set('x', K.clamp(v, X.min, X.max)); }
  view(d, w) {
    const { y0, y1 } = this, X = d.x, Y = d.y || {}, L = d.lines, p = this.st.p, cols = ['blue', 'orange', 'green', 'purple', 'red'], col = (i) => L[i].color || cols[i] || 'gray', yT = K.ticks(y0, y1, 5), lw = Math.max(...yT.map((t) => this.tw(K.fmt(t, /^[£$€%]/.test(Y.unit) ? Y.unit : '', 1), 13))) + 10, ew = w > 560 && L.length > 1 ? Math.min(150, Math.max(...L.map((q) => this.tw(q.label, 14, 700))) + 14) : 12;
    const l = lw, W = w - l - ew, top = 30, H = Math.min(300, Math.max(210, w * 0.42)), PX = (x) => l + ((x - X.min) / (X.max - X.min)) * W, PY = (y) => top + (1 - (y - y0) / (y1 - y0)) * H, yr = X.unit === 'year';
    this.G = { l, W };
    const id = 'c' + Math.round(w), n = Math.round(W / 3), path = (f, q) => { let o = '', pen = 0; for (let i = 0; i <= n; i++) { const x = X.min + ((X.max - X.min) * i) / n, y = f(x, q); if (Number.isFinite(y)) { o += `${pen ? 'L' : 'M'}${K.r(PX(x))},${K.r(K.clamp(PY(y), -500, 1500))}`; pen = 1; } else pen = 0; } return o; };
    let s = `<clipPath id="${id}"><rect x="${l}" y="${top - 3}" width="${W}" height="${H + 6}"/></clipPath>`;
    for (const t of yT) s += K.line(l, PY(t), l + W, PY(t), t === 0 ? 'gray' : 'line') + K.T(l - 8, PY(t), K.fmt(t, /^[£$€%]/.test(Y.unit) ? Y.unit : '', 1), { a: 'end', z: 13, c: 'dim' });
    for (const t of K.ticks(X.min, X.max, w < 460 ? 4 : 7)) s += K.T(PX(t), top + H + 16, yr ? String(t) : K.num(t, 1), { a: 'middle', z: 13, c: 'dim' });
    if (Y.label) s += K.T(0, 8, Y.label + (Y.unit && !/^[£$€%]/.test(Y.unit) ? ` (${Y.unit})` : ''), { z: 13, c: 'dim' });
    if (X.label) s += K.T(l + W, top + H + 35, X.label + (X.unit && !yr ? ` (${X.unit})` : ''), { a: 'end', z: 13, c: 'dim' });
    const moved = Object.keys(p).some((k) => p[k] !== this.p0[k]);
    let g = '';
    if (moved) L.forEach((q, i) => { if (q.expr) g += `<path d="${path(this.F[i], this.p0)}" fill="none" style="stroke:${K.col(col(i))}" stroke-width="3" stroke-dasharray="7 5" opacity=".6"/>`; });
    L.forEach((q, i) => { g += `<path d="${path(this.F[i], p)}" fill="none" style="stroke:${K.col(col(i))}" stroke-width="3" stroke-linejoin="round"/>`; if (q.data && q.data.length < 40) for (const [a, b] of q.data) g += `<circle cx="${K.r(PX(a))}" cy="${K.r(PY(b))}" r="4" style="fill:${K.col(col(i))}"/>`; });
    s += `<g clip-path="url(#${id})">${g}</g>`;
    const vals = L.map((q, i) => this.F[i](this.st.x, p)), x = PX(this.st.x);
    if (ew > 12) {
      const e = L.map((q, i) => { let y; for (let k = n; k >= 0 && !Number.isFinite(y); k--) y = this.F[i](X.min + ((X.max - X.min) * k) / n, p); return { i, y: K.clamp(PY(y), top, top + H) }; }).sort((a, b) => a.y - b.y);
      for (let k = 1; k < e.length; k++) e[k].y = Math.max(e[k].y, e[k - 1].y + 18);
      const ov = Math.max(0, e.at(-1).y - top - H); e.forEach((q) => (s += K.T(l + W + 8, q.y - ov, L[q.i].label, { w: 700 })));
    }
    s += `<rect class="track" data-track="x" x="${l}" y="${top}" width="${W}" height="${H + 24}" fill="transparent"/>` + K.line(x, top, x, top + H, 'ink', 2.4);
    vals.forEach((v, i) => { if (Number.isFinite(v) && v >= y0 && v <= y1) s += `<circle cx="${K.r(x)}" cy="${K.r(PY(v))}" r="5" style="fill:${K.col(col(i))};stroke:var(--bg)" stroke-width="2"/>`; });
    const xs = yr ? String(Math.round(this.st.x)) : K.fmt(+this.st.x.toPrecision(3), X.unit);
    s += K.knob('x', x, top + H, { v: this.st.x, min: X.min, max: X.max, step: X.step || (X.max - X.min) / 50, label: X.label || 'x', text: xs });
    return K.svg(w, top + H + (X.label ? 44 : 26), s, d.title || 'Plot') + `<div aria-live="polite" class="row" style="gap:4px 20px;margin-top:8px"><span>${K.rich(X.label || 'x')} ${xs}:</span>${vals.map((v, i) => `<span class="cw" style="--c:${K.col(col(i))}">${K.rich(L[i].label)} ${Number.isFinite(v) ? K.fmt(+v.toPrecision(4), Y.unit) : 'no value'}</span>`).join('')}</div>` + (Object.keys(p).length ? `<div class="sls">${Object.entries(this.P).map(([k, q]) => K.slider('p', { ...q, arg: k, v: p[k], text: K.fmt(p[k], q.unit) })).join('')}</div>${moved ? '<div class="n" style="margin-top:4px">Dashed: the starting values.</div>' : ''}` : '');
  }
});
}
