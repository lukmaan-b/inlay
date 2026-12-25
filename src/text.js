{
const K = InlayKit;
const parse = (t) => String(t).split(/(\{[^{}]+\})/).map((s) => { if (!/^\{.+\}$/.test(s)) return s; const b = s.slice(1, -1).trim(); if (b[0] === '=') { const [e, unit, dp] = b.slice(1).split('|').map((x) => x.trim()); return { k: 'calc', f: K.expr(e), src: e, unit, dp }; } if (b[0] === '?') { const m = b.slice(1).match(/^([^:]+):([^|]*)\|?([\s\S]*)$/); return m ? { k: 'if', f: K.expr(m[1]), src: m[1], a: m[2].trim(), b: m[3].trim() } : { k: 'bad', src: s }; } return { k: 'var', v: b }; });
K.def('text', class extends K.Base {
  static need = ['text', 'vars'];
  static check(d) {
    const ids = Object.keys(d.vars);
    for (const [k, v] of Object.entries(d.vars)) if (!(v.min < v.max) || typeof v.value !== 'number') return `"${k}" needs numbers for "value", "min" and "max".`;
    for (const p of parse(d.text)) {
      if (p.k === 'bad') return `Cannot read ${p.src}. Write {?test: then | otherwise}`;
      if (p.k === 'var' && !ids.includes(p.v)) return `{${p.v}} is not in "vars". For a calculation write {=${p.v}}.`;
      if (p.f) for (const v of p.f.vars) if (!ids.includes(v)) return `"${v}" in "${p.src}" is not in "vars".`;
    }
  }
  static hint = 'Drag a boxed number left or right, or use − and +.';
  static css = `
p{margin:0;font-size:18px;line-height:2.2;max-width:38em}
.v{display:inline-flex;align-items:stretch;background:var(--ink);color:var(--bg);border-radius:9px;line-height:1.6;white-space:nowrap;vertical-align:baseline}
.v button{background:none;border:0;color:var(--bg);min-height:0;padding:0 8px;font-size:17px;line-height:1.5}.v button:hover:not(:disabled){background:color-mix(in srgb,var(--bg) 22%,transparent)}
.v span{cursor:ew-resize;touch-action:none;user-select:none;font-weight:800;padding:0 3px}
.r{font-weight:800;border-bottom:4px solid var(--orange)}`;
  init(d) { this.P = parse(d.text); this.st.v = Object.fromEntries(Object.entries(d.vars).map(([k, v]) => [k, v.value])); }
  sp(k) { return this._d.vars[k].step || 1; }
  set(_, v, k) { const q = this._d.vars[k]; this.st.v[k] = K.snap(v, q.min, q.max, this.sp(k)); this.emit({ ...this.st.v }); }
  act(n, k) { this.set(0, this.st.v[k] + (n === 'up' ? 1 : -1) * this.sp(k), k); }
  move(_, x, y, k) { const g = this._drag; g.v0 ??= this.st.v[k]; this.set(0, g.v0 + Math.round((x - g.x) / 7) * this.sp(k), k); }
  view(d) {
    const V = this.st.v;
    return `<p data-box>${this.P.map((p) => {
      if (typeof p === 'string') return K.rich(p);
      if (p.k === 'var') { const q = d.vars[p.v], v = V[p.v], t = K.fmt(v, q.unit); return `<span class="v"><button data-act="dn" data-arg="${p.v}" aria-label="Less"${v <= q.min ? ' disabled' : ''}>−</button><span data-drag="v" data-arg="${p.v}" data-v="${v}" data-step="${this.sp(p.v)}" data-min="${q.min}" data-max="${q.max}" tabindex="0" role="slider" aria-label="${K.esc(q.label || p.v)}" aria-valuemin="${q.min}" aria-valuemax="${q.max}" aria-valuenow="${v}" aria-valuetext="${K.esc(t)}">${K.esc(t)}</span><button data-act="up" data-arg="${p.v}" aria-label="More"${v >= q.max ? ' disabled' : ''}>+</button></span>`; }
      const r = p.f(V);
      return p.k === 'if' ? `<span class="r" style="font-weight:700">${K.rich(r ? p.a : p.b)}</span>` : `<span class="r">${K.esc(K.fmt(p.dp ? +r.toFixed(+p.dp) : r, p.unit))}</span>`;
    }).join('')}</p>`;
  }
});
}
