{
const K = InlayKit, COL = ['blue', 'orange', 'green', 'purple', 'red'];
K.def('weigh', class extends K.Base {
  static need = ['criteria', 'options'];
  static check(d) {
    const c = Object.keys(d.criteria);
    if (c.length > 5) return 'At most five criteria.';
    if (Object.keys(d.options).length < 2) return 'Give at least two options.';
    for (const [o, s] of Object.entries(d.options)) for (const k of c) if (typeof s[k] !== 'number') return `"${o}" has no score for "${k}".`;
  }
  static hint = 'Set how much each thing matters. The order updates.';
  init(d) { this.st.w = { ...d.criteria }; this.max = Math.max(...Object.values(d.options).flatMap(Object.values)); this.max = d.max || (this.max <= 5 ? 5 : this.max <= 10 ? 10 : 100); }
  set(_, v, k) { this.st.w[k] = v; this.emit({ weights: { ...this.st.w } }); }
  view(d, w) {
    const W = this.st.w, C = Object.keys(W), tot = C.reduce((s, k) => s + W[k], 0), O = Object.entries(d.options), sc = (o) => (tot ? C.reduce((s, k) => s + o[k] * W[k], 0) / tot : 0), ord = O.map(([n, o]) => [n, sc(o)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const slim = w < 460, lw = slim ? 0 : Math.min(190, Math.max(...O.map(([n]) => this.tw(n, 15, 800))) + 14), BW = w - lw - 48, RH = slim ? 50 : 38;
    let s = '';
    O.forEach(([n, o]) => {
      const i = ord.indexOf(n), y = this.a('y' + n, i * RH, K.MOVE);
      let x = lw, g = '';
      C.forEach((k, j) => { const seg = this.a(n + k, tot ? ((o[k] * W[k]) / tot / this.max) * BW : 0, this.$.querySelector('input:active') ? 0 : K.MOVE); g += K.rect(x, slim ? y + 22 : y + 8, Math.max(0, seg - 1.5), 21, K.col(COL[j]), { r: 0 }); x += seg; });
      s += `<g key="${K.esc(n)}">${K.T(slim ? 0 : lw - 10, slim ? y + 11 : y + 18, n, { a: slim ? 'start' : 'end', w: i ? 600 : 800, z: 14 })}${g}${K.T(x + 7, (slim ? y + 22 : y + 8) + 10.5, sc(o).toFixed(1), { w: i ? 600 : 800 })}</g>`;
    });
    return K.svg(w, O.length * RH, s, d.title || 'Options') + `<div class="sls">${C.map((k, j) => K.slider('w', { arg: k, label: `<`, min: 0, max: 10, step: 1, v: W[k], text: String(W[k]) }).replace('&lt;', `<i class="sw" style="--c:${K.col(COL[j])};margin-right:8px"></i>${K.rich(k)}`)).join('')}</div><div aria-live="polite" style="margin-top:8px;min-height:1.5em">${tot ? `<b>${K.esc(ord[0])}</b> is first, ${(sc(d.options[ord[0]]) - sc(d.options[ord[1]])).toFixed(1)} ahead of <b>${K.esc(ord[1])}</b>. Scores are out of ${this.max}.` : 'Give at least one thing some weight.'}</div>`;
  }
});
}
