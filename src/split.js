{
const K = InlayKit;
const parts = (d) => K.pairs(d.parts).map(([label, v, c], i) => { const [n, color] = Array.isArray(v) ? v : [v, c]; return { label, v: n, color: color || ['blue', 'orange', 'green', 'purple', 'red'][i] || 'gray' }; });
const id = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
K.def('split', class extends K.Base {
  static need = ['parts'];
  static check(d) {
    const P = parts(d), sum = P.reduce((s, p) => s + p.v, 0), ids = P.map((p) => id(p.label));
    if (P.length < 2) return '"parts" needs at least two.';
    if (d.total && Math.abs(sum - d.total) > 1e-6) return `The parts add up to ${sum}, not the total of ${d.total}.`;
    for (const r of d.results || []) for (const v of K.expr(r.expr).vars) if (!ids.includes(v) && v !== 'total') return `"${v}" in "${r.expr}" is not a part. Use: ${ids.join(', ')}, total.`;
  }
  static hues(d) { return parts(d).map((p) => p.color); }
  static hint = 'Drag a dot to move an amount from one part to its neighbour.';
  init(d) { this.P = parts(d); this.T = this.P.reduce((s, p) => s + p.v, 0); this.sp = d.step || +(this.T / 100).toPrecision(1); this.R = (d.results || []).map((r) => ({ ...r, f: K.expr(r.expr) })); }
  cum(i) { return this.P.slice(0, i + 1).reduce((s, p) => s + p.v, 0); }
  set(_, v, i) {
    i = +i;
    const P = this.P, a = this.cum(i - 1), b = this.cum(i + 1);
    v = K.clamp(K.snap(v, 0, this.T, this.sp), a, b);
    P[i].v = +(v - a).toFixed(8); P[i + 1].v = +(b - v).toFixed(8);
    this.emit(Object.fromEntries(P.map((p) => [id(p.label), p.v])));
  }
  move(_, x, y, i) { this.set(0, (x / this.w) * this.T, i); }
  view(d, w) {
    const P = this.P, T = this.T, u = d.unit || '', H = 54, y = 14, cy = y + H / 2;
    let s = '', k = '', x = 0;
    P.forEach((p, i) => {
      const pw = (p.v / T) * w;
      s += K.rect(x, y, pw, H, K.tint(p.color, 40), { r: 0 }) + K.rect(x, y, pw, 6, K.col(p.color), { r: 0 });
      const L = this.wrap(p.label, pw - 34, 14, 700);
      if (L.length < 3 && L.every((l) => this.tw(l, 14, 700) < pw - 32)) s += K.T(x + pw / 2, cy + 3, L, { a: 'middle', w: 700, lh: 16 });
      x += pw;
      if (i < P.length - 1) k += K.line(x, y - 8, x, y + H + 8, 'ink', 2.4) + K.knob('d', x, cy, { arg: i, v: this.cum(i), min: this.cum(i - 1), max: this.cum(i + 1), step: this.sp, label: `Between ${p.label} and ${P[i + 1].label}`, text: `${p.label} ${K.fmt(p.v, u)}, ${P[i + 1].label} ${K.fmt(P[i + 1].v, u)}` });
    });
    const V = { total: T, ...Object.fromEntries(P.map((p) => [id(p.label), p.v])) };
    return K.svg(w, H + 28, s + k, d.title || 'Split') + `<div class="lg" style="margin:8px 0 0">${P.map((p) => `<span><i class="sw" style="--c:${K.col(p.color)}"></i>${K.rich(p.label)}&nbsp;<b>${K.fmt(p.v, u)}</b>&nbsp;(${Math.round((p.v / T) * 100)}%)</span>`).join('')}</div>` + (this.R.length ? `<div class="row" aria-live="polite" style="gap:12px 36px;margin-top:16px;align-items:flex-start">${this.R.map((r) => { const v = r.f(V); return `<div><div style="font-size:14px;color:var(--dim)">${K.rich(r.label)}</div><div class="big">${Number.isFinite(v) ? K.fmt(v, r.unit ?? u) : 'not possible'}</div></div>`; }).join('')}</div>` : '');
  }
});
}
