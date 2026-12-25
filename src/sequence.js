{
const K = InlayKit;
const parse = (s) => { const m = String(s).match(/^\s*([^>~:]+?)\s*(~>|>)\s*([^:]+?)\s*:\s*([^|]*?)\s*(?:\|\s*([\s\S]*))?$/); return m && { a: m[1], b: m[3], soft: m[2] === '~>', label: m[4], text: m[5] || '' }; };
K.def('sequence', class extends K.Base {
  static need = ['actors', 'steps'];
  static check(d) {
    for (const s of d.steps) {
      const m = parse(s);
      if (!m) return `Cannot read ${JSON.stringify(s)}. Write "From>To: label | explanation"`;
      for (const n of [m.a, m.b]) if (!d.actors.includes(n)) return `"${n}" is not in "actors".`;
    }
  }
  static hint = '';
  init(d) { this.M = d.steps.map(parse); }
  texts() { return this.M.map((m) => m.text); }
  act(n, i) { this.step = +i; }
  view(d, w) {
    const A = d.actors, n = A.length, slim = w < 110 * n, pad = Math.min(70, w / n / 2), gap = n > 1 ? Math.min(230, (w - pad * 2) / (n - 1)) : 0, X = (a) => pad + A.indexOf(a) * gap, W = pad * 2 + gap * (n - 1);
    const heads = A.map((a) => this.wrap(a, Math.max(56, gap - 22), slim ? 13 : 14, 600)), hh = Math.max(...heads.map((h) => h.length)) * 17 + 16;
    const box = (i) => { const bw = Math.max(...heads[i].map((l) => this.tw(l, 14, 700))) + 18; return [pad + i * gap - bw / 2, 0, bw, hh]; };
    const t = this.a('m' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true);
    let y = hh + 12, s = '', rows = '', run;
    this.M.forEach((m, i) => {
      const a = X(m.a), b = X(m.b), self = a === b, z = 13.5, room = self ? Math.max(gap - 46, W - a - 46 > gap ? gap - 42 : 60) : Math.abs(b - a) - 18, L = this.wrap(`${i + 1}. ${m.label}`, Math.max(74, room), z, 600), lh = L.length * 16;
      const past = i < this.step, on = i === this.step, c = on ? 'ink' : past ? 'lit' : 'rest', y1 = y + lh + 8;
      const go = (e) => { const j = A.indexOf(m.b); run = K.trace([{ ...e, id: j, to: K.boxPts(...box(j), 9), in: [X(m.b), hh] }], t); return run[0]; };
      let g = on ? K.rect(0, y - 7, W, lh + (self ? 34 : 26), 'var(--panel)', { r: 9 }) : '';
      if (self) {
        const right = a + 40 < W - 40, f = right ? 1 : -1;
        const d = `M${a},${y + 5}h${f * 28}q${f * 6},0 ${f * 6},6v8q0,6 ${-f * 6},6h${-f * 28}`, e = { d, len: 82.5, tip: [a, y + 25, right ? Math.PI : 0], soft: m.soft };
        g += K.wire(e, c, past ? 4 : 2.4) + (on ? go(e) : '') + K.T(a + f * 42, y + 15, L, { z, a: right ? 'start' : 'end', w: on ? 700 : 600, lh: 16,  c: on || past ? 'ink' : 'dim' });
        y += Math.max(lh, 28) + 18;
      } else {
        const e = { d: `M${K.r(a)},${K.r(y1)}H${K.r(b)}`, len: Math.abs(b - a), tip: [b, y1, b > a ? 0 : Math.PI], soft: m.soft };
        g += K.T((a + b) / 2, y + lh / 2, L, { a: 'middle', z, w: on ? 700 : 600, lh: 16,  c: on || past ? 'ink' : 'dim' }) + K.wire(e, c, past ? 4 : 2.4) + (on ? go(e) : '');
        y = y1 + 22;
      }
      rows += `<g key="${i}" ${K.btn('g', i, `${m.a} to ${m.b}: ${m.label}`)}>${g}</g>`;
    });
    A.forEach((a, i) => { const x = pad + i * gap, bw = box(i)[2]; s += K.line(x, hh, x, y, 'line', 2.4); rows += K.rect(x - bw / 2, 0, bw, hh, K.act(run[2][i] || 0), { r: 9 }) + K.T(x, hh / 2, heads[i], { a: 'middle', w: 700, z: slim ? 13 : 14, lh: 17 }); });
    return K.svg(W, y, s + rows + `<g>${run[1]}</g>`, d.title || 'Sequence');
  }
});
}
