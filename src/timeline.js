{
const K = InlayKit;
K.def('timeline', class extends K.Base {
  static need = ['spans'];
  static check(d) { for (const s of d.spans) if (!Array.isArray(s) || typeof s[1] !== 'number' || typeof s[2] !== 'number' || s[2] < s[1]) return `Cannot read ${JSON.stringify(s)}. Write ["name", start, end, "colour", "text"]`; }
  static hues(d) { return d.spans.map((s) => s?.[3]); }
  static hint = 'Drag the line to see what is happening at each moment.';
  init(d) { this.lo = d.min ?? Math.min(...d.spans.map((s) => s[1])); this.hi = d.max ?? Math.max(...d.spans.map((s) => s[2])); this.st.v = d.at ?? this.lo + (this.hi - this.lo) * 0.3; }
  f(v) { const u = this._d.unit || ''; return u === 'year' ? String(Math.round(v)) : K.fmt(+v.toPrecision(3), u); }
  set(_, v) { this.st.v = v; this.emit({ at: v }); }
  move(_, x) { const { l, W } = this.G; this.set(0, K.clamp(this.lo + ((x - l) / W) * (this.hi - this.lo), this.lo, this.hi)); }
  view(d, w) {
    const S = d.spans, slim = w < 520, lw = slim ? 0 : Math.min(180, Math.max(...S.map((s) => this.tw(s[0], 14, 700))) + 14), l = lw + 8, W = w - l - 12, RH = slim ? 44 : 32, top = 34, H = top + S.length * RH, X = (v) => l + ((v - this.lo) / (this.hi - this.lo || 1)) * W, v = this.st.v, on = (s) => v >= s[1] && (v < s[2] || (v === s[2] && s[2] === this.hi));
    this.G = { l, W };
    let s = '', lens = '';
    for (const t of K.ticks(this.lo, this.hi, slim ? 4 : 7)) s += K.line(X(t), top - 6, X(t), H, 'line') + K.T(Math.min(X(t), w - this.tw(d.unit === 'year' ? String(t) : K.num(t, 1), 13) / 2), H + 14, d.unit === 'year' ? String(t) : K.num(t, 1), { a: 'middle', z: 13, c: 'dim' });
    S.forEach((q, i) => {
      const y = top + i * RH, a = on(q), x0 = X(q[1]), x1 = X(q[2]), c = q[3] || 'gray', by = slim ? y + 20 : y + 6, len = d.unit === 'year' ? `${q[1]}–${q[2]}` : this.f(q[2] - q[1]), tw = this.tw(len, 13);
      const name = K.T(slim ? l : 0, slim ? y + 9 : y + RH / 2, slim ? `${q[0]}, ${len}` : this.wrap(q[0], lw, 14, 700)[0], { w: a ? 800 : 700, c: a ? 'ink' : 'dim', halo: slim });
      if (slim) lens += name; else s += name;
      s += K.rect(x0, by, Math.max(2.5, x1 - x0), 20, a ? K.col(c) : K.tint(c, 40), { r: 4 });
      if (!slim) lens += x1 + tw + 8 < l + W + 12 ? K.T(x1 + 6, y + RH / 2, len, { z: 13, c: 'dim', halo: 1 }) : K.T(x0 - 6, y + RH / 2, len, { z: 13, a: 'end', c: 'dim', halo: 1 });
    });
    s += `<rect class="track" data-track="v" x="${l - 8}" y="${top - 30}" width="${W + 16}" height="${H - top + 30}" fill="transparent"/>`;
    const x = X(v), lab = d.unit === 'year' ? this.f(v) : this.f(v), tw = this.tw(lab, 14, 800) / 2;
    s += K.line(x, 14, x, H, 'ink', 2.4) + lens + K.knob('v', x, 14, { v, min: this.lo, max: this.hi, step: d.step || (this.hi - this.lo) / 50, label: 'Moment', text: lab }) + K.T(x + tw * 2 + 22 > w ? x - 15 : x + 15, 12, lab, { a: x + tw * 2 + 22 > w ? 'end' : 'start', w: 800, halo: 1 });
    const now = S.filter(on);
    return K.svg(w, H + 24, s, d.title || 'Timeline') + `<div aria-live="polite" style="margin-top:8px;min-height:1.5em">${lab}: ${now.length ? now.map((q) => `<b>${K.esc(q[0])}</b>`).join(', ') : 'nothing is running'}</div>` + (S.some((q) => q[4]) ? `<ul class="dl">${S.filter((q) => q[4]).map((q) => `<li class="${on(q) ? 'on' : ''}"><b>${K.esc(q[0])}.</b> ${K.rich(q[4])}</li>`).join('')}</ul>` : '');
  }
});
}
