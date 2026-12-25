{
const K = InlayKit;
const build = (label, v) => {
  const n = { label, kids: [], text: typeof v === 'string' ? v : '' };
  if (Array.isArray(v)) n.kids = v.map((x) => (typeof x === 'object' && x ? build(...Object.entries(x)[0]) : build(String(x), null)));
  else if (v && typeof v === 'object') n.kids = Object.entries(v).map(([k, x]) => build(k, x));
  return n;
};
K.def('tree', class extends K.Base {
  static need = ['tree'];
  static check(d) { if (typeof d.tree !== 'object' || Object.keys(d.tree).length !== 1) return '"tree" must have exactly one root, such as {"Animals":{"Mammals":["Cat","Dog"]}}.'; }
  static hint = 'Click any item to see its path from the root and everything under it.';
  init(d) {
    this.root = build(...Object.entries(d.tree)[0]);
    this.L = [];
    const go = (n, p, dep) => { n.p = p; n.d = dep; n.i = this.L.push(n) - 1; n.kids.forEach((k) => go(k, n, dep + 1)); n.end = this.L.length; };
    go(this.root, null, 0);
  }
  act(_, i) { this.st.sel = this.st.sel === +i ? null : +i; this.emit({ path: this.path().map((n) => n.label) }); }
  path() { const o = []; for (let n = this.L[this.st.sel]; n; n = n.p) o.unshift(n); return o; }
  view(d, w) {
    const L = this.L, deep = Math.max(...L.map((n) => n.d)), RH = 34, path = new Set(this.path()), sel = L[this.st.sel];
    const wid = (n) => this.tw(n.label, 14, 700) + 18, col = Array.from({ length: deep + 1 }, (_, k) => Math.max(...L.filter((n) => n.d === k).map(wid)));
    const total = col.reduce((a, b) => a + b, 0) + deep * 34, flat = total > w;
    let y = 0, H;
    if (flat) { L.forEach((n, i) => { n.x = n.d * 22; n.y = i * RH + RH / 2; }); H = L.length * RH; }
    else {
      const gx = Math.min(80, deep ? (w - total) / deep + 34 : 0), X = [0];
      col.forEach((c, k) => (X[k + 1] = X[k] + c + gx));
      const go = (n) => { n.x = X[n.d]; if (!n.kids.length) { n.y = y + RH / 2; y += RH; } else { n.kids.forEach(go); n.y = (n.kids[0].y + n.kids.at(-1).y) / 2; } };
      go(this.root);
      H = y;
    }
    let s = '', top = '';
    for (const n of L) if (n.p) {
      const on = path.has(n) || (sel && n.i > sel.i && n.i < sel.end), p = n.p, x0 = flat ? p.x + 10 : p.x + wid(p);
      const pth = `<path d="${flat ? `M${x0},${p.y + 12}V${n.y}H${n.x}` : `M${K.r(x0)},${K.r(p.y)}C${K.r((x0 + n.x) / 2)},${K.r(p.y)} ${K.r((x0 + n.x) / 2)},${K.r(n.y)} ${K.r(n.x)},${K.r(n.y)}`}" fill="none" style="stroke:${K.col(path.has(n) ? 'lit' : on ? 'ink' : 'rest')}" stroke-width="${path.has(n) ? 4 : 2.4}"/>`;
      if (on) top += pth; else s += pth;
    }
    s += top;
    for (const n of L) {
      const on = path.has(n), sub = sel && n.i > sel.i && n.i < sel.end;
      s += `<g key="${n.i}" ${K.btn('n', n.i, n.label, { on: sel === n })}>${K.rect(n.x, n.y - 12, wid(n), 24, on || sub ? 'var(--tint)' : 'var(--box)', { r: 9, s: on ? 'var(--lit)' : '', sw: 4 })}${K.T(n.x + 9, n.y, n.label, { w: 700, c: 'ink' })}</g>`;
    }
    const under = sel ? sel.end - sel.i - 1 : 0, texts = L.filter((n) => n.text);
    return K.svg(flat ? w : Math.min(w, total + deep * 46), H, s, d.title || 'Tree') + `<div aria-live="polite" style="margin-top:10px;min-height:1.5em">${sel ? this.path().map((n) => (n === sel ? `<b>${K.esc(n.label)}</b>` : K.esc(n.label))).join(' › ') + (under ? `, with ${under} item${under > 1 ? 's' : ''} under it` : '') : `${L.length - 1} items under <b>${K.esc(this.root.label)}</b>`}</div>` + (texts.length ? `<ul class="dl">${texts.map((n) => `<li class="${n === sel ? 'on' : ''}"><b>${K.esc(n.label)}.</b> ${K.rich(n.text)}</li>`).join('')}</ul>` : '');
  }
});
}
