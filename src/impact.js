{
const K = InlayKit;
K.def('impact', class extends K.Base {
  static kinds = true;
  static need = ['nodes', 'edges'];
  static check(d) {
    const ids = Object.keys(d.nodes);
    for (const [k, l] of Object.entries(d.any || {})) for (const n of [k, ...l]) if (!ids.includes(n)) return `"${n}" in "any" is not a node.`;
    for (const n of d.down || []) if (!ids.includes(n)) return `"${n}" in "down" is not a node.`;
    return K.edgeErr(d.edges, ids, 'edges');
  }
  static hint = 'Click a part to switch it off. Click again to bring it back.';
  init(d) { this.N = K.nodes(d); this.E = d.edges.map(K.edge); this.st.down = new Set(d.down || []); }
  act(n, id) {
    const s = this.st.down;
    if (n === 'reset') s.clear(); else s.has(id) ? s.delete(id) : s.add(id);
    this.visit++;
    this.emit({ down: [...s], broken: Object.keys(this.solve()).filter((k) => !s.has(k)) });
  }
  solve() {
    // 0 = switched off, n = stopped n hops later. Soft edges only degrade.
    const at = {}, any = this._d.any || {};
    for (const n of this.st.down) at[n] = 0;
    for (let go = 1, k = 1; go; k++) {
      go = 0;
      for (const id in this.N) if (at[id] == null) {
        const deps = this.E.filter((e) => e.a === id && !e.soft).map((e) => e.b), grp = any[id] || [];
        if (deps.some((x) => !grp.includes(x) && at[x] != null && at[x] < k) || (grp.length && grp.every((x) => at[x] != null && at[x] < k))) { at[id] = k; go = 1; }
      }
    }
    return at;
  }
  view(d, w) {
    const N = this.N, ids = Object.keys(N), g = K.graph(this, ids, this.E, w, K.nodeSize(this, N)), at = this.solve(), far = Math.max(0, ...Object.values(at));
    const t = this.a('p' + this.visit, far, K.MOVE * far, 0, true), down = this.st.down;
    const bad = (n) => at[n] != null && at[n] <= t + 1e-6;
    const weak = (n) => !bad(n) && this.E.some((e) => e.a === n && bad(e.b));
    let s = '', top = '';
    for (const e of [...g.E].sort((a, b) => bad(a.b) - bad(b.b))) s += K.wire(e, bad(e.b) ? (bad(e.a) && !e.soft ? 'red' : 'orange') : 'rest');
    for (const e of g.E) if (e.L) s += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: 1, lh: 16, c: 'dim' });
    for (const id of ids) {
      const b = bad(id), k = weak(id), p = g.P[id], off = down.has(id), x = K.r(p.x + p.w / 2 - 3), y = K.r(p.y - p.h / 2 + 3);
      const mark = b || k ? `<g transform="translate(${x} ${y})"><circle r="9.5" style="fill:var(--${b ? 'red' : 'orange'});stroke:var(--bg)" stroke-width="2"/><path d="${b ? 'M-3.5,-3.5L3.5,3.5M3.5,-3.5L-3.5,3.5' : 'M-4,0H4'}" style="stroke:var(--bg)" stroke-width="2.4"/></g>` : '';
      s += `<g key="${K.esc(id)}" ${K.btn('n', id, `${N[id].label}: ${off ? 'switched off' : b ? 'stopped' : k ? 'weakened' : 'working'}`, { on: off })}>${K.node(id, { ...N[id], color: '' }, p, off ? { fill: 'var(--red)', ink: 'bg' } : b ? { fill: K.tint('red', 26) } : k ? { fill: K.tint('orange', 28) } : {})}${mark}</g>`;
    }
    const stop = ids.filter((n) => at[n] != null && !down.has(n)), wk = ids.filter((n) => at[n] == null && this.E.some((e) => e.a === n && at[e.b] != null)), nm = (l) => l.map((n) => `<b>${K.esc(K.plain(N[n].label))}</b>`).join(', ');
    const msg = !down.size ? `All ${ids.length} parts are working.` : `Off: ${nm([...down])}. ${stop.length ? `Stopped as a result: ${nm(stop)}. ` : 'Nothing else stops. '}${wk.length ? `Still working with less: ${nm(wk)}.` : ''}`;
    return K.svg(g.W, g.H, s, d.title || 'Dependencies') + `<div class="row" style="margin-top:14px;align-items:flex-start;flex-wrap:nowrap"><div aria-live="polite" style="flex:1;min-height:2.9em">${msg}</div><button data-act="reset"${down.size ? '' : ' disabled'}>Reset</button></div>` + K.nodeList(N);
  }
});
}
