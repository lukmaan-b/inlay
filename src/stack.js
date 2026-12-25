{
const K = InlayKit;
const show = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
// What the stack holds after step n. `gone` is the call that has just returned.
const at = (d, n) => {
  const F = [];
  let gone, moved, set;
  d.steps.slice(0, n + 1).forEach((s) => {
    gone = null; moved = 0; set = s.vars || {};
    if (s.return !== undefined) { gone = { ...F.pop(), out: s.return }; moved = -1; }
    if (s.call) { F.push({ name: s.call, vars: {} }); moved = 1; gone = null; }
    if (F.length) Object.assign(F.at(-1).vars, set);
  });
  return { F, gone, moved, set };
};
K.def('stack', class extends K.Base {
  static need = ['steps'];
  static check(d) {
    let n = 0;
    for (const [i, s] of d.steps.entries()) {
      if (s.return !== undefined && !n--) return `Step ${i + 1} returns, but no call is open.`;
      if (s.call) n++;
      else if (!n && s.return === undefined) return `Step ${i + 1} comes when no call is open. Start with a step that has "call".`;
    }
    if (d.code) return K.spanErr(d);
  }
  static css = `${K.PRECSS}
.c{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}.c.v{grid-template-columns:minmax(0,1fr) auto}pre{align-self:start}`;
  span() { return K.HOP; }
  view(d, w) {
    const all = d.steps.map((_, i) => at(d, i)), { F, gone, moved, set } = all[this.step], side = d.code && w > 560, room = side ? 300 : w - 4;
    const frames = all.flatMap((q) => [...q.F, ...(q.gone ? [q.gone] : [])]), rows = Math.max(0, ...frames.map((f) => Object.keys(f.vars).length));
    const row = (k, v) => `${k} = ${show(v)}`, deep = Math.max(...all.map((q) => q.F.length + (q.gone ? 1 : 0)));
    const fw = Math.min(room, Math.max(170, ...frames.map((f) => Math.max(this.mw(f.name, 14, 700), this.tw(`returned ${show(f.out ?? '')}`, 14, 700), ...Object.entries(f.vars).map(([k, v]) => this.mw(row(k, v), 13, 600) + 12)) + 28)));
    const fh = Math.max(50, 34 + rows * 21 + (rows ? 5 : 0)), gap = 34, x = side ? 2 : Math.max(2, (w - fw) / 2 - 2), y = (i) => 2 + i * (fh + gap), cx = x + fw / 2, top = F.length - 1;
    const t = this.a('s' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true), box = (i) => K.boxPts(x, y(i), fw, fh, 9);
    let s = '', run = ['', '', {}];
    const fit = (v, z, k) => this.fit(v, fw - 28, z, k);
    const line = (i, up) => { const a = y(i) + fh, b = y(i + 1); return up ? { d: `M${K.r(cx)},${K.r(b)}V${K.r(a)}`, tip: [cx, a, -Math.PI / 2], in: [cx, a], to: box(i), id: i } : { d: `M${K.r(cx)},${K.r(a)}V${K.r(b)}`, tip: [cx, b, Math.PI / 2], in: [cx, b], to: box(i + 1), id: i + 1 }; };
    const wire = (q) => `<path d="${q.d}" fill="none" style="stroke:var(--rest)" stroke-width="2.4"/>` + K.arrow(...q.tip, 'rest');
    for (let i = 0; i < top; i++) s += wire(line(i));
    if (gone && F.length) s += wire(line(top, true));
    if (moved && top + (gone ? 1 : 0) > 0) run = K.trace([{ ...line(gone ? top : top - 1, !!gone), len: gap }], t);
    else if (F.length) run = ['', K.ring(box(top), [cx, y(top)]), { [top]: 1 }];
    s += `<g>${run[0]}</g>`;
    F.forEach((f, i) => {
      s += `<g key="${i}">` + K.rect(x, y(i), fw, fh, K.act(run[2][i] || 0), { r: 9 }) + K.T(x + 14, y(i) + 19, fit(f.name, 14, 700), { mono: 1, w: 700 });
      Object.entries(f.vars).forEach(([k, v], j) => { const yy = y(i) + 44 + j * 21, ch = i === top && k in set; s += (ch ? K.rect(x + 8, yy - 10, Math.min(fw - 16, this.mw(row(k, v), 13, 600) + 12), 20, K.tint('orange', 45)) : '') + K.T(x + 14, yy, fit(row(k, v), 13, 600), { mono: 1, z: 13 }); });
      s += '</g>';
    });
    if (gone) { const i = F.length; s += K.rect(x + 1.2, y(i) + 1.2, fw - 2.4, fh - 2.4, 'none', { r: 8, s: 'var(--rest)', sw: 2.4, dash: K.DASH.join(' ') }) + K.T(x + 14, y(i) + 19, fit(gone.name, 14, 600), { mono: 1, c: 'dim' }) + K.T(x + 14, y(i) + 38, `returned ${show(gone.out)}`, { w: 800 }); }
    const pic = K.svg(side ? fw + 4 : w, y(deep - 1) + fh + 2, s + `<g>${run[1]}</g>`, d.title || 'Call stack');
    return `<div class="c${side ? ' v' : ''}">${d.code ? K.pre(d.code, d.steps[this.step].lines) : ''}<div>${pic}</div></div>`;
  }
});
}
