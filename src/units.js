{
const K = InlayKit;
const grp = (v) => K.pairs(v).map(([label, q]) => { const [n, color] = [].concat(q); return { label, n, color: color || 'gray' }; });
K.def('units', class extends K.Base {
  static need = ['views'];
  static check(d) {
    const t = Object.entries(d.views).map(([k, v]) => [k, grp(v).reduce((s, g) => s + g.n, 0)]);
    for (const [k, n] of t) if (n !== t[0][1]) return `Every view must hold the same total. "${t[0][0]}" has ${t[0][1]} and "${k}" has ${n}.`;
    if (t[0][1] > 1000) return 'At most 1,000 dots. Let each dot stand for more, and say so with "per".';
  }
  static hues(d) { return Object.values(d.views).flatMap((v) => grp(v).map((g) => g.color)); }
  static hint = 'Switch views to regroup the same dots.';
  init(d) { this.names = Object.keys(d.views); this.st.cur = 0; }
  static nobar = true;
  count() { return this.names?.length || 0; }
  act(_, i) { this.step = +i; }
  onstep(i) { this.st.old = this.P; this.st.cur = i; }
  view(d, w) {
    const G = grp(d.views[this.names[this.st.cur]]), N = G.reduce((s, g) => s + g.n, 0), r = N <= 60 ? 9 : N <= 150 ? 7 : N <= 400 ? 5 : 3.6, p = r * 2 + (r > 6 ? 4 : 2.4), slim = w < 520, per = d.per || 1;
    const most = Math.max(...Object.values(d.views).map((v) => grp(v).length)), cols = slim ? 1 : Math.min(G.length, 4), bw = (w - (cols - 1) * 24) / cols, inrow = Math.max(4, Math.floor(Math.min(bw, G.length === 1 ? Math.max(260, w * 0.62) : bw) / p));
    const P = [];
    let s = '', y = 0, H = 0, i = 0;
    for (let k = 0; k < G.length; k += cols) {
      let rowH = 0;
      G.slice(k, k + cols).forEach((g, j) => {
        const x = j * (bw + 24), L = this.wrap(g.label, bw - 4, 14, 700);
        s += K.T(x, y + L.length * 8.5, L, { w: 700, lh: 17 }) + K.T(x, y + L.length * 17 + 9, `${K.num(g.n * per)}${d.unit ? ' ' + d.unit : ''}, ${K.num((g.n / N) * 100)}%`, { z: 13, c: 'dim' });
        const y0 = y + 34 + 24;
        for (let q = 0; q < g.n; q++) P[i++] = [x + r + (q % inrow) * p, y0 + Math.floor(q / inrow) * p, g.color];
        rowH = Math.max(rowH, 58 + Math.ceil(g.n / inrow) * p + 14);
      });
      y += rowH;
    }
    H = this.a('h', y, K.MOVE);
    this.P = P;
    const t = this.visit ? this.a('t' + this.visit, 1, K.MOVE, 0) : 1, O = this.st.old;
    P.forEach(([x, yy, c], q) => { const o = O?.[q] || [x, yy, c]; s += `<circle cx="${K.r(o[0] + (x - o[0]) * t)}" cy="${K.r(o[1] + (yy - o[1]) * t)}" r="${r}" style="fill:${K.col(t > 0.5 ? c : o[2])}"/>`; });
    return `<div style="margin-bottom:14px">${K.seg('v', this.names.map((n, j) => [j, n]), this.st.cur, 'View')}</div>` + K.svg(w, H, s, d.title || 'Dots') + (per > 1 ? `<div class="n" style="margin-top:4px">Each dot is ${K.num(per)}${d.unit ? ' ' + K.esc(d.unit) : ''}.</div>` : '');
  }
});
}
