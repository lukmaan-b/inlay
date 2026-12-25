{
const K = InlayKit;
K.def('bars', class extends K.Base {
  static check(d) {
    if (!d.series && !d.values) return 'Give "series" ({"name":{"label":number}}) or "values" ({"label":number}).';
    for (const [n, s] of Object.entries(d.series || { values: d.values })) for (const [k, v] of Object.entries(s)) if (typeof v !== 'number') return `"${k}" in "${n}" must be a number.`;
  }
  static hint = (d) => (d.series && Object.keys(d.series).length > 1 ? 'Switch between the sets. The thin mark is where each bar was.' : '');
  init(d) { this.S = d.series || { '': d.values }; this.names = Object.keys(this.S); this.st = { cur: 0, was: 0 }; }
  static nobar = true;
  count() { return this.names?.length || 0; }
  act(_, i) { this.step = +i; }
  onstep(i) { this.st = { was: this.st.cur, cur: i }; }
  view(d, w) {
    const { cur, was } = this.st, V = this.S[this.names[cur]], old = this.S[this.names[was]], keys = [...new Set(Object.values(this.S).flatMap(Object.keys))], u = d.unit || '', all = Object.values(this.S).flatMap(Object.values), lo = Math.min(0, ...all), hi = Math.max(0, ...all);
    const order = keys.filter((k) => k in V); if (d.sort !== false) order.sort((a, b) => V[b] - V[a]);
    const slim = w < 460, lw = slim ? 0 : Math.min(200, Math.max(...keys.map((k) => this.tw(k, 14, 600))) + 14), vw = Math.max(...all.map((v) => this.tw(K.fmt(v, u, 1), 14, 700))) + 12, RH = slim ? 46 : 34, neg = lo < 0 ? vw : 0, W = w - lw - vw - neg, X = (v) => lw + neg + ((v - lo) / (hi - lo || 1)) * W, H = keys.length * RH;
    let s = '';
    for (const k of keys) {
      const i = order.indexOf(k), here = i >= 0, y = this.a('y' + k, (here ? i : keys.length) * RH, K.MOVE), v = this.a('v' + k, here ? V[k] : 0, K.MOVE), x0 = X(0), x1 = X(v), c = d.colors?.[k] || (d.mark && !d.mark.includes(k) ? 'gray' : 'blue'), by = slim ? y + 21 : y + 6;
      const g = was !== cur && old[k] != null ? K.rect(X(old[k]) - 1, by - 3, 2.5, 26, 'var(--ink)', { r: 1 }) : '';
      s += `<g key="${K.esc(k)}"${here ? '' : ' opacity="0"'}>${K.T(slim ? 0 : lw - 10, slim ? y + 10 : y + RH / 2 - 1, slim ? k : this.wrap(k, lw - 10, 14, 600).slice(0, 2), { a: slim ? 'start' : 'end', w: 600, lh: 15 })}${K.rect(Math.min(x0, x1), by, Math.max(1, Math.abs(x1 - x0)), 20, K.col(c), { r: 4 })}${g}${K.T(v < 0 ? x1 - 7 : Math.max(x1, was !== cur && old[k] != null ? 0 : 0) + 7, by + 10, K.fmt(here ? V[k] : 0, u, 1), { w: 700, halo: 1, a: v < 0 ? 'end' : 'start' })}</g>`;
    }
    if (!slim || neg) s = K.line(X(0), 0, X(0), H, 'gray', 1) + s;
    return (this.names.length > 1 ? `<div style="margin-bottom:14px">${K.seg('s', this.names.map((n, i) => [i, n]), cur, 'Set')}</div>` : '') + K.svg(w, H, s, d.title || 'Bars');
  }
});
}
