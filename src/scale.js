{
const K = InlayKit;
K.def('scale', class extends K.Base {
  static need = ['items'];
  static check(d) { for (const i of d.items) if (!Array.isArray(i) || !(i[1] > 0)) return `Cannot read ${JSON.stringify(i)}. Write ["name", number above 0]`; if (d.items.length < 2) return '"items" needs at least two.'; }
  static hues(d) { return d.items.map((i) => i?.[2]); }
  static hint = 'Lengths are to scale; pale bars run off the edge. Move the slider to zoom out, or click an item to fit it to the width.';
  init(d) { this.I = [...d.items].sort((a, b) => a[1] - b[1]); this.lo = Math.log10(this.I[0][1]); this.hi = Math.log10(this.I.at(-1)[1]); this.st.z = Math.log10(d.full || this.I[1][1]); }
  set(_, v) { this.st.z = v; }
  act(_, i) { this.st.z = Math.log10(this.I[i][1]); }
  view(d, w) {
    const I = this.I, u = d.unit || '', z = this.a('z', this.st.z, this.$.querySelector('input:active') ? 0 : K.MOVE), full = 10 ** z, slim = w < 520, lw = slim ? 0 : Math.min(220, Math.max(...I.map((i) => this.tw(i[0], 14, 700))) + 14), vw = Math.max(...I.map((i) => this.tw(K.fmt(i[1], u, 1), 14, 700))) + 24, W = w - lw - vw, RH = slim ? 48 : 36;
    let s = '';
    I.forEach(([n, v], i) => {
      const y = i * RH, len = (v / full) * W, out = len > W * 1.0005, by = slim ? y + 21 : y + 8, L = Math.min(len, W), c = I[i][2] || 'blue';
      s += `<g key="${i}" ${K.btn('f', i, `Fit ${n}, ${K.fmt(v, u)}`)}>${K.rect(0, y, w, RH, 'transparent')}${K.T(slim ? 0 : lw - 10, slim ? y + 11 : y + 18, n, { a: slim ? 'start' : 'end', w: 700 })}${K.rect(lw, by, Math.max(L, 0.6), 20, out ? K.tint(c, 38) : K.col(c), { r: out ? 0 : 4 })}${out ? `<path d="M${lw + W},${by}l10,10l-10,10Z" style="fill:${K.tint(c, 38)}"/>` : ''}${K.T(lw + (out ? W + 14 : Math.max(L, 1) + 7), by + 10, K.fmt(v, u, 1), { w: 700 })}</g>`;
    });
    const fit = I.filter((i) => i[1] <= full * 1.0005).at(-1), next = I.find((i) => i[1] > full * 1.0005);
    return K.svg(w, I.length * RH, s, d.title || 'Scale') + `<div class="sls">${K.slider('z', { label: 'Full width is', min: this.lo, max: this.hi, step: 0.01, v: this.st.z, text: K.fmt(+full.toPrecision(2), u, 1) })}</div><div aria-live="polite" style="min-height:1.5em">${next && fit ? `<b>${K.esc(next[0])}</b> is ${K.num(+(next[1] / fit[1]).toPrecision(2))} times <b>${K.esc(fit[0])}</b>.` : `<b>${K.esc(I.at(-1)[0])}</b> is ${K.num(+(I.at(-1)[1] / I[0][1]).toPrecision(2))} times <b>${K.esc(I[0][0])}</b>.`}</div>`;
  }
});
}
