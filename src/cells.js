{
const K = InlayKit;
K.def('cells', class extends K.Base {
  static need = ['steps'];
  static check(d) {
    if (!d.cells && !d.steps[0]?.cells) return 'Give "cells", a list of values, at the top or in the first step.';
    let c = d.cells;
    for (const [i, s] of d.steps.entries()) { c = s.cells || c; for (const n of [...(s.mark || []), ...(s.done || []), ...Object.values(s.ptr || {}), ...(s.window || [])]) if (n < -1 || n > c.length) return `Step ${i + 1} points at position ${n}, but there are ${c.length} cells (counting from 0).`; }
  }
  static hint = '';
  at(i) { for (let j = i; j >= 0; j--) if (this._d.steps[j].cells) return this._d.steps[j].cells; return this._d.cells; }
  view(d, w) {
    const st = d.steps[this.step], C = this.at(this.step), n = Math.max(...d.steps.map((_, i) => this.at(i).length)), big = Math.max(...d.steps.flatMap((_, i) => this.at(i)).map((c) => this.tw(String(c), 16, 600))), cw = Math.max(26, Math.min(Math.max(48, big + 20), (w - 8) / n)), W = cw * n + 8, y = 14, ch = Math.max(38, Math.min(48, cw)), names = [...new Set(d.steps.flatMap((s) => Object.keys(s.ptr || {})))], X = (i) => 4 + i * cw;
    const seen = {}, mark = new Set(st.mark), done = new Set(st.done);
    let s = '', win = '';
    if (st.window) { const a = this.a('w0', X(st.window[0])), b = this.a('w1', X(st.window[1] + 1)); win = K.rect(a, y - 7, b - a, ch + 14, 'var(--tint)', { r: 9, s: 'var(--lit)', sw: 4 }); }
    C.forEach((c, i) => {
      const k = `${c}#${(seen[c] = (seen[c] || 0) + 1)}`, x = this.a('x' + k, X(i), K.MOVE), m = mark.has(i), dn = done.has(i), blank = c === '' || c == null;
      s += `<g key="${K.esc(k)}">${K.rect(x + 2, y, cw - 4, ch, m ? K.tint('orange', 48) : dn ? K.tint('green', 30) : blank ? 'var(--bg)' : 'var(--box)', { r: 9, s: blank ? 'var(--rest)' : '', sw: 2.4, dash: blank ? K.DASH.join(' ') : '' })}${K.T(x + cw / 2, y + ch / 2, String(c ?? ''), { a: 'middle', z: Math.min(16, cw * 0.42 + 3), w: m ? 800 : 700 })}</g>`;
    });
    for (let i = 0; i < C.length; i++) s += K.T(X(i) + cw / 2, y + ch + 17, String(i), { a: 'middle', z: 13, c: 'dim' });
    const row = {};
    for (const p of names) {
      const i = st.ptr?.[p];
      if (i == null) continue;
      const r = (row[i] = (row[i] ?? -1) + 1), x = this.a('p' + p, X(i) + cw / 2, K.MOVE), py = y + ch + 29;
      s += `<g key="p${K.esc(p)}">${r ? '' : K.wire({ d: `M${K.r(x)},${py + 19}V${py - 4}`, len: 23, tip: [x, py - 4, -Math.PI / 2] }, 'ink')}${K.T(x, py + 28 + r * 17, p, { a: 'middle', w: 700, halo: 1 })}</g>`;
    }
    const most = Math.max(0, ...d.steps.map((q) => { const c = {}; return Math.max(0, ...Object.values(q.ptr || {}).map((i) => (c[i] = (c[i] || 0) + 1))); }));
    return K.svg(W, y + ch + 26 + (names.length ? 24 + most * 17 : 0), win + s, d.title || 'Cells');
  }
});
}
