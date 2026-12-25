{
const K = InlayKit;
K.def('guess', class extends K.Base {
  static need = ['min', 'max', 'answer'];
  static max = 640;
  static check(d) { if (!(d.answer >= d.min && d.answer <= d.max)) return '"answer" must be between "min" and "max".'; if (d.log && d.min <= 0) return 'With "log", "min" must be above 0.'; }
  static hint = 'Drag the dot to your guess, then check it.';
  init(d) { this.f = d.log ? Math.log10 : (v) => v; this.g = d.log ? (v) => 10 ** v : (v) => v; this.a0 = this.f(d.min); this.a1 = this.f(d.max); this.st.v = d.start != null ? this.f(d.start) : (this.a0 + this.a1) / 2; }
  val() { const d = this._d, v = this.g(this.st.v); return d.step ? K.snap(v, d.min, d.max, d.step) : +v.toPrecision(d.log ? 2 : 3); }
  set(_, v) { if (!this.st.done) this.st.v = v; }
  move(_, x) { this.set(0, K.clamp(this.a0 + ((x - 12) / (this.w - 24)) * (this.a1 - this.a0), this.a0, this.a1)); }
  act(n) { this.st.done = n === 'check'; if (this.st.done) this.emit({ guess: this.val(), answer: this._d.answer }); }
  view(d, w) {
    const u = d.unit || '', { done } = this.st, W = w - 24, X = (t) => 12 + ((t - this.a0) / (this.a1 - this.a0)) * W, y = 58, x = X(this.st.v), v = this.val(), ax = X(this.f(d.answer)), p = this.a('p', done ? 1 : 0, K.MOVE), yr = u === 'year', F = (q, b) => (yr ? String(q) : K.fmt(q, u, b));
    let s = `<rect class="track" data-track="v" x="0" y="${y - 24}" width="${w}" height="48" fill="transparent"/>` + K.line(12, y, 12 + W, y, 'rest', 5);
    const T = d.log ? Array.from({ length: Math.floor(this.a1 + 1e-9) - Math.ceil(this.a0 - 1e-9) + 1 }, (_, i) => Math.ceil(this.a0 - 1e-9) + i) : K.ticks(d.min, d.max, w < 420 ? 4 : 6);
    for (const t of T) s += K.line(X(t), y - 5, X(t), y + 5, 'rest', 2.4) + K.T(X(t), y + 22, yr ? String(t) : K.num(this.g(t), 1), { a: X(t) < 20 ? 'start' : X(t) > w - 20 ? 'end' : 'middle', z: 13, c: 'dim' });
    if (p > 0) { const xx = x + (ax - x) * p; s += K.line(x, y, xx, y, 'orange', 5); if (p === 1) { const t = F(d.answer, 1), h = this.tw(t, 15, 800) / 2; s += `<circle cx="${K.r(ax)}" cy="${y}" r="8" style="fill:var(--orange);stroke:var(--bg)" stroke-width="2"/>` + K.T(K.clamp(ax, h, w - h), y + 44, t, { a: 'middle', z: 15, w: 800, halo: 1 }); } }
    const tx = `${done ? 'You: ' : ''}${F(v, 1)}`, hw = this.tw(tx, 18, 800) / 2;
    s += K.T(K.clamp(x, hw, w - hw), 18, tx, { a: 'middle', z: 18, w: 800 }) + (done ? `<circle cx="${K.r(x)}" cy="${y}" r="7" style="fill:var(--bg);stroke:var(--ink)" stroke-width="2.4"/>` : K.knob('v', x, y, { v: this.st.v, min: this.a0, max: this.a1, step: (this.a1 - this.a0) / 100, label: d.title || 'Your guess', text: F(v) }));
    const r = v / d.answer, off = v === d.answer ? 'Exactly right.' : yr ? `${Math.abs(v - d.answer)} years out.` : Math.abs(v - d.answer) <= Math.abs(d.answer) * 0.05 ? 'Within 5%.' : d.answer > 0 && (r > 2 || r < 0.5) ? `Your guess is ${r > 1 ? K.num(+r.toPrecision(2)) + ' times too high' : K.num(+(1 / r).toPrecision(2)) + ' times too low'}.` : `Your guess is ${K.fmt(+Math.abs(v - d.answer).toPrecision(3), u)} too ${v > d.answer ? 'high' : 'low'}.`;
    return K.svg(w, y + 54, s, d.title || 'Guess') + `<div class="row" style="margin-top:6px">${done ? '<button data-act="again">Guess again</button>' : '<button class="p" data-act="check">Check</button>'}</div><div aria-live="polite" style="margin-top:10px;visibility:${done ? 'visible' : 'hidden'}"><b>${F(d.answer)}.</b> ${off} ${K.rich(d.text || '')}</div>`;
  }
});
}
