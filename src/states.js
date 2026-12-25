{
const K = InlayKit;
K.def('states', class extends K.Base {
  static need = ['states', 'moves'];
  static check(d) {
    const ids = Array.isArray(d.states) ? d.states : Object.keys(d.states), e = K.edgeErr(d.moves, ids, 'moves');
    if (e) return e;
    if (d.moves.some((m) => !K.edge(m).label)) return 'Every move needs an event name: "idle>loading: fetch".';
    if (d.start && !ids.includes(d.start)) return `"start" is "${d.start}", which is not a state.`;
  }
  static hint = 'Send an event. Greyed events do nothing in the current state.';
  init(d) {
    const s = Array.isArray(d.states) ? Object.fromEntries(d.states.map((x) => [x, x])) : d.states;
    this.N = K.nodes({ nodes: s });
    this.E = d.moves.map((m, i) => ({ ...K.edge(m), i }));
    this.st = { cur: d.start || Object.keys(s)[0], log: [] };
  }
  act(n, ev) {
    const s = this.st;
    if (n === 'reset') { this.init(this._d); this.visit++; return; }
    const e = this.E.find((x) => x.a === s.cur && x.label === ev);
    if (!e) return;
    s.log.push([ev, e.b, e.i]);
    s.last = e.i;
    s.cur = e.b;
    this.visit++;
    this.emit({ state: s.cur, event: ev });
  }
  view(d, w) {
    const N = this.N, s = this.st, g = K.graph(this, Object.keys(N), this.E, w, K.nodeSize(this, N)), t = s.log.length ? this.a('p' + this.visit, 1, K.HOP, 0, true) : 1;
    const run = s.last != null ? K.trace(s.log.map((l) => K.hop(g, N, g.E[l[2]])), s.log.length - 1 + t, true) : ['', K.ring(K.outline(N[s.cur], g.P[s.cur]), [0, 0]), { [s.cur]: 1 }];
    let o = '';
    for (const e of g.E) o += K.wire(e, e.a === s.cur || e.i === s.last ? 'ink' : 'rest');
    o += `<g>${run[0]}</g>`;
    for (const e of g.E) { const can = e.a === s.cur; o += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: 1, lh: 16, w: can ? 700 : 600, c: can ? 'ink' : 'dim' }); }
    for (const id in N) o += K.node(id, N[id], g.P[id], { on: run[2][id] });
    o += `<g>${run[1]}</g>`;
    const evs = [...new Set(this.E.map((e) => e.label))], can = new Set(this.E.filter((e) => e.a === s.cur).map((e) => e.label));
    const nm = (id) => `<b>${K.esc(K.plain(N[id].label))}</b>`, tail = s.log.slice(-4), start = s.log.length > 4 ? s.log.at(-5)[1] : d.start || Object.keys(N)[0];
    return K.svg(g.W, g.H, o, d.title || 'States') + `<div class="row" style="margin-top:14px">${evs.map((e) => `<button data-act="e" data-arg="${K.esc(e)}"${can.has(e) ? '' : ' disabled'}>${K.esc(e)}</button>`).join('')}</div><div aria-live="polite" style="margin-top:10px;min-height:2.9em">${s.log.length > 4 ? '… ' : ''}${nm(start)}${tail.map(([e, b]) => ` → ${K.esc(e)} → ${nm(b)}`).join('')}${s.log.length ? ' <button data-act="reset" style="margin-left:6px;min-height:30px;padding:3px 11px">Start again</button>' : ''}</div>` + K.nodeList(N, s.cur);
  }
});
}
