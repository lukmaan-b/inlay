{
const K = InlayKit;
K.def('layers', class extends K.Base {
  static need = ['layers'];
  static hint = 'Move the slider to pull the layers apart. Click a layer to pick it out.';
  init(d) { this.L = d.layers.map((l) => (typeof l === 'string' ? { label: l } : l)); this.st.v = d.apart ?? 60; }
  static nobar = true;
  count() { return this.L?.length || 0; }
  onstep(i) { this.st.sel = i; }
  act(_, i) { this.st.sel = this.st.sel === +i ? null : +i; this.emit({ layer: this.st.sel }); }
  set(_, v) { this.st.v = v; }
  view(d, w) {
    const L = this.L, n = L.length, slim = w < 520, lw = Math.min(slim ? w * 0.42 : 230, Math.max(...L.map((l) => this.tw(l.label, 15, 800))) + 4), A = Math.min(slim ? w - lw - 26 : 360, w - lw - 40), hx = A / 2, hy = hx * 0.42, th = 12, cur = this.hov != null ? +this.hov : this.st.sel, gap = th + 1 + (this.st.v / 100) * (hy * 0.95), H = hy * 2 + (th + 1 + hy * 0.95) * (n - 1) + th + 6, used = hy * 2 + gap * (n - 1) + th, y0 = (H - used) / 2 + hy;
    const Y = L.map((_, i) => y0 + i * gap);
    // labels keep their distance even when the layers are closed up
    const ly = [...Y]; for (let i = 1; i < n; i++) ly[i] = Math.max(ly[i], ly[i - 1] + 22);
    const sh = (ly.at(-1) - Y.at(-1)) / 2; ly.forEach((_, i) => (ly[i] -= sh));
    let s = '';
    for (let i = n - 1; i >= 0; i--) {
      const l = L[i], y = Y[i], c = l.color || K.NAMES[i % 5], on = cur === i, p = (dx, dy) => `${K.r(hx + dx)},${K.r(y + dy)}`, st = `stroke:var(--${on ? 'ink' : 'bg'})`, W = on ? 4 : 1.5;
      s += `<g key="${i}" data-hov="${i}" ${K.btn('l', i, l.label, { on: this.st.sel === i })}><path d="M${p(-hx, 0)}L${p(0, hy)}L${p(hx, 0)}V${K.r(y + th)}L${p(0, hy + th)}L${p(-hx, th)}Z" style="fill:${K.col(c)};${st}" stroke-width="${W}" stroke-linejoin="round"/><path d="M${p(0, -hy)}L${p(hx, 0)}L${p(0, hy)}L${p(-hx, 0)}Z" style="fill:${K.tint(c, 62)};${st}" stroke-width="${W}" stroke-linejoin="round"/></g>`;
    }
    L.forEach((l, i) => { const on = cur === i; s += `<g data-hov="${i}" data-act="l" data-arg="${i}"><path d="M${K.r(hx * 2 + 1)},${K.r(Y[i] + th / 2)}L${K.r(hx * 2 + 20)},${K.r(ly[i] + 4)}" fill="none" style="stroke:${K.col(on ? 'ink' : 'rest')}" stroke-width="${on ? 4 : 2.4}"/>${K.T(hx * 2 + 25, ly[i] + 4, this.wrap(l.label, lw, 15, 700), { z: 15, w: on ? 800 : 700, lh: 17 })}</g>`; });
    return K.svg(w, H, s, d.title || 'Layers') + `<div class="sls" style="margin-top:6px">${K.slider('v', { label: 'Apart', min: 0, max: 100, v: this.st.v, text: `${this.st.v}%` })}</div>` + (L.some((l) => l.text) ? `<ul class="dl">${L.map((l, i) => `<li class="${cur === i ? 'on' : ''}"><b>${K.rich(l.label)}.</b> ${K.rich(l.text || '')}</li>`).join('')}</ul>` : '');
  }
});
}
