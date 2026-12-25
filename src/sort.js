{
const K = InlayKit;
K.def('sort', class extends K.Base {
  static need = ['bins', 'items'];
  static check(d) { if (d.bins.length < 2) return '"bins" needs at least two.'; for (const [k, v] of Object.entries(d.items)) if (!d.bins.includes([].concat(v)[0])) return `"${k}" belongs in "${[].concat(v)[0]}", which is not one of the bins.`; }
  static hint = 'Drag each item to where it belongs, or click the item and then the box.';
  static css = `
.pool{display:flex;flex-wrap:wrap;gap:8px;min-height:44px}.pool button{background:var(--ink);color:var(--bg);touch-action:none;cursor:grab;user-select:none}
.pool button:hover:not(:disabled){background:color-mix(in srgb,var(--ink) 85%,var(--bg))}
.pool button[aria-pressed=true]{outline:4px solid var(--lit);outline-offset:0}
.pool .mv{position:relative;z-index:3;cursor:grabbing;pointer-events:none}
.bins{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px;margin-top:14px}
.bin{padding:10px 12px;min-height:112px;text-align:left;display:flex;flex-direction:column;align-items:flex-start;font-size:15px;font-weight:600}
.bin.ov{outline:4px solid var(--lit);outline-offset:-2px;background:var(--tint)}
.bin span{display:block;font-size:14px;margin-top:5px}.bin span i{font-style:normal;font-weight:800;margin-right:7px;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:4px;color:var(--bg);font-size:13px}`;
  init(d) { this.I = Object.entries(d.items).map(([t, v]) => ({ t, b: [].concat(v)[0], why: [].concat(v)[1] || '' })); const R = K.rng(d.seed || 3); this.O = this.I.map((_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); this.st = { put: {}, sel: null, last: null, dx: 0, dy: 0 }; }
  place(i, b) { const s = this.st; s.put[i] = b; s.last = +i; s.sel = null; this.emit({ item: this.I[i].t, bin: b, right: this.I[i].b === b }); }
  act(n, a) { const s = this.st; if (n === 'pick') s.sel = s.sel === +a ? null : +a; else if (n === 'bin') { const i = s.sel ?? this.O.find((q) => !(q in s.put)); if (i != null) this.place(i, a); } else this.init(this._d); }
  over(e) { return this._bins?.find((q) => e[0] > q.x && e[0] < q.x + q.w && e[1] > q.y && e[1] < q.y + q.h)?.n; }
  move(_, x, y, i) {
    const s = this.st, g = this._drag;
    if (!g?.moved) return;
    if (s.mv !== +i) { const b = g.box.getBoundingClientRect(), k = g.box.offsetWidth / b.width; this._bins = [...this.$.querySelectorAll('.bin')].map((n) => { const r = n.getBoundingClientRect(); return { n: n.dataset.arg, x: (r.left - b.left) * k, y: (r.top - b.top) * k, w: r.width * k, h: r.height * k }; }); }
    s.mv = +i; s.dx = x - g.x; s.dy = y - g.y; s.ov = this.over([x, y]);
  }
  drop(_, x, y, i, moved) { const s = this.st; if (!moved) this.act('pick', i); else if (s.ov) this.place(i, s.ov); s.mv = s.ov = null; }
  view(d) {
    const { put, sel, last, mv, dx, dy, ov } = this.st, left = this.O.filter((i) => !(i in put)), n = this.I.length, ok = Object.entries(put).filter(([i, b]) => this.I[i].b === b).length, L = last != null && this.I[last];
    return `<div data-box><div class="pool">${left.map((i) => `<button key="${i}" data-act="pick" data-drag="c" data-arg="${i}" aria-pressed="${sel === i}" class="${mv === i ? 'mv' : ''}"${mv === i ? ` style="transform:translate(${K.r(dx)}px,${K.r(dy)}px)"` : ''}>${K.rich(this.I[i].t)}</button>`).join('') || `<div class="row"><b>${ok} of ${n} right.</b> <button data-act="again" style="background:var(--box);color:var(--ink);cursor:pointer">Start again</button></div>`}</div><div class="bins">${d.bins.map((b) => `<button class="bin${ov === b ? ' ov' : ''}" data-act="bin" data-arg="${K.esc(b)}"><b>${K.rich(b)}</b>${Object.keys(put).filter((i) => this.I[i].b === b).map((i) => { const r = put[i] === b; return `<span><i style="background:var(--${r ? 'green' : 'red'})">${r ? '✓' : '✕'}</i>${K.rich(this.I[i].t)}</span>`; }).join('')}</button>`).join('')}</div></div><div aria-live="polite" style="margin-top:12px;min-height:2.9em">${L ? `<b>${K.rich(L.t)}</b> ${put[last] === L.b ? 'is right' : `is not ${K.rich(put[last])}`}: <b>${K.rich(L.b)}</b>. ${K.rich(L.why)}` : ''}</div>`;
  }
});
}
