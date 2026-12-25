{
const K = InlayKit;
const walk = (t, f) => (Array.isArray(t) ? t.forEach((x) => walk(x, f)) : typeof t === 'object' && t ? Object.values(t).forEach((x) => walk(x, f)) : f(t));
K.def('formula', class extends K.Base {
  static need = ['terms', 'vars', 'solve'];
  static check(d) {
    const ids = Object.keys(d.vars), out = Object.keys(d.solve)[0], used = [];
    if (!out) return '"solve" must name the result: {"E":"m * c^2"}.';
    walk(d.terms, (t) => used.push(t));
    for (const v of K.expr(d.solve[out]).vars) if (!ids.includes(v)) return `"${v}" in "solve" is not in "vars".`;
    for (const v of ids) if (!used.includes(v)) return `"${v}" is in "vars" but not in "terms".`;
  }
  static hint = 'Change a value and watch the result.';
  static css = `
.f{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-size:27px;line-height:1.2;font-weight:800}
.f+.f{font-size:20px;margin-top:14px;font-weight:700}
.f>span,.fr span,.su span{display:inline-flex;align-items:center;gap:8px}
.f .s{color:var(--c);border-bottom:4px solid var(--c);padding:0 2px}
.f .fr{display:inline-grid;justify-items:center;gap:4px}.f .fr>span:first-child{border-bottom:2.4px solid var(--ink);padding:0 6px 4px}
.f .su{font-size:max(13px,.62em);transform:translateY(-.65em);margin-left:-9px}.f .ro{border-top:2.4px solid var(--ink);padding:3px 6px 0;position:relative;margin-left:.65em}.ro::before{content:"√";position:absolute;left:-.68em;top:-.12em;font-size:1.15em}
.f .o{background:var(--box);border-radius:9px;padding:3px 11px}`;
  init(d) { const cols = ['blue', 'orange', 'green', 'purple', 'red']; this.V = Object.fromEntries(Object.entries(d.vars).map(([k, v], i) => [k, { label: k, color: cols[i] || 'gray', ...(typeof v === 'number' ? { value: v, fixed: true } : v) }])); this.out = Object.keys(d.solve)[0]; this.f = K.expr(d.solve[this.out]); this.st.v = Object.fromEntries(Object.entries(this.V).map(([k, v]) => [k, v.value])); }
  set(_, v, k) { this.st.v[k] = v; this.emit({ ...this.st.v, [this.out]: this.f(this.st.v) }); }
  view(d) {
    const V = this.st.v, r = this.f(V), res = Number.isFinite(r) ? K.fmt(r, d.unit) : 'no value';
    // with numbers in, neighbours need a × between them, and a unit under a power needs brackets
    const val = (t) => (typeof t === 'object' ? !!(t.over || t.root) : t in this.V);
    const J = (l, num) => l.map((t, i) => (num && i && val(t) && (val(l[i - 1]) || typeof l[i - 1] === 'object') ? '<span>×</span>' : '') + T(t, num, l[i + 1]?.sup)).join('');
    const T = (t, num, pw) => {
      if (Array.isArray(t)) return `<span>${J(t, num)}</span>`;
      if (typeof t === 'object') return t.over ? `<span class="fr">${T([].concat(t.over), num)}${T([].concat(t.under), num)}</span>` : t.sup != null ? `<span class="su">${T([].concat(t.sup), num)}</span>` : `<span class="ro">${T([].concat(t.root), num)}</span>`;
      if (typeof t === 'string' && t in this.V) return `<span class="s" style="--c:${K.col(this.V[t].color)}">${num ? K.esc(pw && this.V[t].unit ? `(${K.fmt(V[t], this.V[t].unit)})` : K.fmt(V[t], this.V[t].unit)) : K.esc(t)}</span>`;
      if (t === this.out) return num ? `<span class="o">${K.esc(res)}</span>` : `<span>${K.esc(t)}</span>`;
      return `<span>${K.esc(t)}</span>`;
    };
    return `<div class="f">${J(d.terms)}</div><div class="f" aria-live="polite">${J(d.terms, 1)}</div><div class="sls">${Object.entries(this.V).map(([k, v]) => (v.fixed ? '' : K.slider('v', { ...v, arg: k, step: v.step || (v.max - v.min) / 100, v: V[k], label: `[${K.NAMES.includes(v.color) ? v.color : 'gray'}|${v.label}]`, text: K.fmt(V[k], v.unit) }))).join('')}</div>`;
  }
});
}
