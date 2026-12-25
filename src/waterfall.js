{
const K = InlayKit;
K.def('waterfall', class extends K.Base {
  static need = ['bars'];
  static check(d) {
    for (const [i, b] of d.bars.entries()) {
      if (!Array.isArray(b) || typeof b[0] !== 'string' || (b[1] != null && typeof b[1] !== 'number')) return `Cannot read ${JSON.stringify(b)}. Write ["name", change, "text"], or ["name"] for the total so far.`;
      if (!i && b[1] == null) return 'The first bar needs the starting amount.';
    }
  }
  static hint = '';
  init(d) { let sum = 0; this.B = d.bars.map(([name, v, text], i) => { const from = i && v != null ? sum : 0; if (v != null) sum += v; return { name, v, text, from, to: sum, total: !i || v == null }; }); }
  count() { return this.B?.length || 0; }
  texts() { const f = (v) => K.fmt(v, this._d.unit || ''); return this.B.map((b, i) => b.text ?? (!i ? `**${b.name}** is ${f(b.to)}.` : b.total ? `**${b.name}** comes to ${f(b.to)}.` : `**${b.name}** ${b.v < 0 ? 'takes away' : 'adds'} ${f(Math.abs(b.v))}, which makes ${f(b.to)}.`)); }
  act(_, i) { this.step = +i; }
  view(d, w) {
    const B = this.B, u = d.unit || '', cur = this.step, slim = w < 460, lw = slim ? 0 : Math.min(200, Math.max(...B.map((b) => this.tw(b.name, 14, 800))) + 14), say = (b) => (b.total ? K.fmt(b.to, u) : (b.v < 0 ? '−' : '+') + K.fmt(Math.abs(b.v), u)), vw = Math.max(...B.map((b) => this.tw(say(b), 14, 800))) + 14, all = B.flatMap((b) => [b.from, b.to]), lo = Math.min(0, ...all), hi = Math.max(0, ...all), neg = lo < 0 ? vw : 4, W = w - lw - vw - neg, X = (v) => lw + neg + ((v - lo) / (hi - lo || 1)) * W, RH = slim ? 54 : 42, BH = 24, Y = (i) => i * RH + (slim ? 36 : RH / 2), t = this.a('g' + this.visit, 1, K.MOVE, this.visit ? 0 : 1);
    let s = lo < 0 ? K.line(X(0), 0, X(0), B.length * RH, 'gray') : '';
    // the running total is carried down from each bar to the next
    B.forEach((b, i) => { if (i < B.length - 1) s += K.line(X(b.to), Y(i) + BH / 2, X(b.to), Y(i + 1) - BH / 2, i < cur ? 'ink' : 'rest', 2.4); });
    B.forEach((b, i) => {
      // on a narrow page the name stands above its bar, so it moves aside for the line that comes down there
      const nw = slim && this.tw(b.name, 14, 800), lx = i ? X(b.total ? b.to : b.from) : w, nx = lx > nw + 6 ? 0 : lx + 8 + nw < w ? lx + 8 : Math.max(0, lx - 8 - nw);
      const on = i === cur, to = on ? b.from + (b.to - b.from) * t : b.to, x0 = Math.min(X(b.from), X(to)), x1 = Math.max(X(b.from), X(to)), c = d.colors?.[b.name] || (b.total ? 'blue' : b.v < 0 ? 'orange' : 'green'), left = Math.max(X(b.from), X(b.to)) + vw > w + 2 || (b.total && b.to < 0);
      s += `<g key="${i}" ${K.btn('b', i, `${b.name}, ${say(b)}`, { on })}>` + K.rect(0, i * RH, w, RH, 'transparent') + K.T(slim ? nx : lw - 8, slim ? Y(i) - 22 : Y(i), slim ? b.name : this.wrap(b.name, lw - 8, 14, 700).slice(0, 2), { a: slim ? 'start' : 'end', w: on ? 800 : 700, lh: 15, c: i <= cur ? 'ink' : 'dim', halo: slim }) + K.rect(x0, Y(i) - BH / 2, Math.max(2, x1 - x0), BH, i <= cur ? K.col(c) : K.tint(c, 40), { r: 4, ...(on && { s: 'var(--ink)', sw: 3 }) }) + K.T(left ? Math.min(X(b.from), X(b.to)) - 8 : Math.max(X(b.from), X(b.to)) + 8, Y(i), say(b), { a: left ? 'end' : 'start', w: on ? 800 : 700, halo: 1, c: i <= cur ? 'ink' : 'dim' }) + '</g>';
    });
    return K.svg(w, B.length * RH, s, d.title || 'Waterfall');
  }
});
}
