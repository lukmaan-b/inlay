{
const K = InlayKit;
const HUES = ['orange', 'purple', 'green', 'red'];
// { package: { module: [classes] } }, or { package: [classes] } when a package has no modules
const parts = (d) => Object.entries(d.packages).map(([id, v], i) => ({ id, hue: HUES[i % 4], kids: Array.isArray(v) ? v : Object.entries(v).map(([m, l]) => ({ id: id + '/' + m, name: m, kids: l })) }));
const under = (c) => (typeof c === 'string' ? [c] : c.kids.flatMap(under));
K.def('packages', class extends K.Uml {
  static need = ['packages', 'classes', 'links'];
  static hint = (d) => (d.steps?.length > 1 ? '' : 'Point at a class, module or package to see what it is joined to.');
  static check(d) {
    const at = {}, all = {};
    for (const [p, v] of Object.entries(d.packages)) {
      if (!v || typeof v !== 'object') return `Package "${p}" must be {"module": ["Class"]} or a list of classes.`;
      all[p] = 1;
      for (const [m, l] of Array.isArray(v) ? [['', v]] : Object.entries(v)) {
        const n = m ? p + '/' + m : p;
        if (!Array.isArray(l) || !l.length) return `"${n}" must be a list of classes.`;
        all[n] = 1;
        for (const c of l) { if (!d.classes[c]) return `"${c}" in "${n}" is not in "classes".`; if (at[c]) return `"${c}" is in both "${at[c]}" and "${n}".`; at[c] = n; }
      }
    }
    const lost = Object.keys(d.classes).find((c) => !at[c]);
    const self = d.links.map(K.edge).find((e) => e && e.a === e.b);
    if (self) return `"${self.a}" is linked to itself, which this diagram does not draw.`;
    return lost ? `"${lost}" is not in any package.` : super.check(d, all);
  }
  init(d) {
    super.init(d);
    this.G = parts(d);
    this.In = {};
    for (const p of this.G) { this.In['/' + p.id] = new Set(under(p)); for (const m of p.kids) if (m.kids) this.In['/' + m.id] = new Set(m.kids); }
  }
  joined(e, cur) { const s = this.In[cur]; return s ? s.has(e.a) !== s.has(e.b) : super.joined(e, cur); }
  // What each package needs from the others, then the same for the modules inside one package
  list(cur) {
    const of = (id, deep) => Object.keys(this.In).filter((k) => this.In[k].has(id))[deep], m = new Map();
    for (const deep of [0, 1]) for (const e of this.E) {
      const [a, b] = e.up ? [e.b, e.a] : [e.a, e.b], p = of(a, deep), q = of(b, deep);
      if (!p || !q || p === q || (deep && of(a, 0) !== of(b, 0))) continue;
      const k = p + '>' + q;
      if (!m.has(k)) m.set(k, { p, q, l: [] });
      m.get(k).l.push(`<code>${K.esc(a)}</code> ${K.esc(e.label || 'to')} <code>${K.esc(b)}</code>`);
    }
    return m.size ? `<ul class="dl">${[...m.values()].map(({ p, q, l }) => `<li class="${cur === p || cur === q ? 'on' : ''}"><b>${K.esc(p.slice(1))}</b> depends on <b>${K.esc(q.slice(1))}</b>${m.has(q + '>' + p) ? ', and the other way round' : ''}: ${l.join(', ')}.</li>`).join('')}</ul>` : '';
  }
  layout(ids, w, size) {
    const S = Object.fromEntries(ids.map((k) => [k, size(k)])), key = w + JSON.stringify(S);
    if (this._k === key) return this._g;
    this._k = key;
    return (this._g = K.regions(this, this.G, this.E, w, S));
  }
});
}
