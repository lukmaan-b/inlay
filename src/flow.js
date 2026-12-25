{
const K = InlayKit;
K.def('flow', class extends K.Base {
  static kinds = true;
  static need = ['nodes', 'edges'];
  static check(d) {
    const ids = Object.keys(d.nodes), e = K.edgeErr(d.edges, ids, 'edges');
    if (e) return e;
    for (const s of d.steps || []) for (const p of [].concat(s.path || [])) {
      const l = p.split('>').map((x) => x.trim());
      for (let i = 0; i < l.length; i++) {
        if (!ids.includes(l[i])) return `"${l[i]}" in the path "${p}" is not a node.`;
        if (i && !d.edges.some((x) => { const q = K.edge(x); return (q.a === l[i - 1] && q.b === l[i]) || (q.b === l[i - 1] && q.a === l[i]); })) return `The path "${p}" uses ${l[i - 1]}>${l[i]}, which is not an edge.`;
      }
    }
  }
  static hint = (d) => (d.steps?.length > 1 ? '' : 'Point at a box to see what it connects to.');
  init(d) { this.N = K.nodes(d); this.E = d.edges.map(K.edge); }
  act(n, id) { this.st.sel = this.st.sel === id ? null : id; }
  span(i) { return K.HOP * Math.max(0, ...[].concat(this._d.steps[i]?.path || []).map((p) => p.split('>').length - 1)); }
  onstep() { this.st.sel = null; }
  view(d, w) {
    const N = this.N, ids = Object.keys(N), g = K.graph(this, ids, this.E, w, K.nodeSize(this, N)), cur = this.hov ?? this.st.sel;
    const step = d.steps?.[this.step], onE = new Set(), near = new Set(), act = new Set(cur ? [cur] : step?.on || []);
    const trips = [].concat(step?.path || []).map((p) => p.split('>').map((x) => x.trim())).map((l) => l.slice(1).map((b, i) => {
      const a = l[i], f = g.E.find((e) => e.a === a && e.b === b), e = f || g.E.find((e) => e.a === b && e.b === a);
      onE.add(e.i);
      return { e, rev: !f };
    }));
    if (cur) { onE.clear(); for (const e of g.E) if (e.a === cur || e.b === cur) { onE.add(e.i); near.add(e.a).add(e.b); } }
    const M = Math.max(0, ...trips.map((x) => x.length)), t = M && this.a('p' + this.visit, M, K.HOP * M, this.visit ? 0 : M, true);
    const run = cur ? [] : trips.filter((x) => x.length).map((tr) => K.trace(tr.map((x) => K.hop(g, N, x.e, x.rev)), Math.min(t, tr.length)));
    let s = '';
    for (const e of [...g.E].sort((a, b) => onE.has(a.i) - onE.has(b.i))) s += K.wire(e, onE.has(e.i) ? 'ink' : 'rest');
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    for (const e of g.E) if (e.L) s += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: 1, lh: 16, c: onE.has(e.i) ? 'ink' : 'dim', w: onE.has(e.i) ? 700 : 600 });
    for (const id of ids) s += `<g key="${K.esc(id)}" data-hov="${K.esc(id)}" ${K.btn('n', id, N[id].label, { on: this.st.sel === id })}>${K.node(id, N[id], g.P[id], { on: Math.max(act.has(id) || near.has(id) ? 1 : 0, ...run.map((r) => r[2][id] || 0)) })}</g>`;
    s += `<g>${[...act].map((id) => K.ring(K.outline(N[id], g.P[id]), [0, 0])).join('')}${run.map((r) => r[1]).join('')}</g>`;
    return K.svg(g.W, g.H, s, d.title || 'Flow') + K.nodeList(N, cur);
  }
});
}
