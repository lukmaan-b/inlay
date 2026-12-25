{
const K = InlayKit;
K.def('decide', class extends K.Base {
  static need = ['ask', 'ends'];
  static check(d) {
    const ids = [...Object.keys(d.ask), ...Object.keys(d.ends)], twice = Object.keys(d.ask).find((k) => k in d.ends);
    if (twice) return `"${twice}" is in both "ask" and "ends".`;
    if (d.start && !(d.start in d.ask)) return `"start" is "${d.start}", which is not in "ask".`;
    for (const [k, q] of Object.entries(d.ask)) {
      if (!q?.q || !q.to || Object.keys(q.to).length < 2) return `"${k}" in "ask" needs "q" (the question) and "to" with at least two answers.`;
      for (const [a, b] of Object.entries(q.to)) if (!ids.includes(b)) return `"${a}" in "${k}" leads to "${b}", which is not defined. Defined: ${ids.join(', ')}`;
    }
  }
  static hint = 'Answer the questions, or click any box to see how to get there.';
  init(d) {
    this.N = { ...Object.fromEntries(Object.entries(d.ask).map(([k, q]) => [k, { label: q.q, text: q.text, color: 'purple' }])), ...Object.fromEntries(Object.entries(K.nodes({ nodes: d.ends })).map(([k, n]) => [k, { color: 'green', ...n }])) };
    this.E = Object.entries(d.ask).flatMap(([a, q]) => Object.entries(q.to).map(([label, b]) => ({ a, b, label })));
    this.s0 = d.start || Object.keys(d.ask)[0];
    this.st = { log: [], from: 0 };
  }
  at() { const l = this.st.log; return l.length ? this.E[l.at(-1)].b : this.s0; }
  // the shortest way from the first question to a box
  way(id) { const via = { [this.s0]: [] }, q = [this.s0]; for (const n of q) this.E.forEach((e, i) => { if (e.a === n && !via[e.b]) { via[e.b] = [...via[n], i]; q.push(e.b); } }); return via[id]; }
  act(n, v) {
    const s = this.st;
    if (n === 'a' && this.E[v].a !== this.at()) return; // a second click before the redraw
    if (n === 'a') { s.from = s.log.length; s.log = [...s.log, +v]; } else { const l = n === 'n' ? this.way(v) : []; if (!l) return; s.log = l; s.from = 0; }
    this.visit++;
    this.emit({ at: this.at(), answers: s.log.map((i) => this.E[i].label) });
  }
  view(d, w) {
    const N = this.N, { log, from } = this.st, cur = this.at(), g = K.graph(this, Object.keys(N), this.E, w, K.nodeSize(this, N)), M = log.length, t = M ? this.a('p' + this.visit, M, K.HOP * (M - from), this.visit ? from : M, true) : 0;
    const run = M ? K.trace(log.map((i) => K.hop(g, N, g.E[i])), t) : ['', '', {}], on = { [this.s0]: 1, ...run[2] };
    let s = '';
    for (const e of g.E) s += K.wire(e, e.a === cur || log.includes(e.i) ? 'ink' : 'rest');
    s += `<g>${run[0]}</g>`;
    for (const e of g.E) { const y = e.a === cur || log.includes(e.i); s += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: 1, lh: 16, c: y ? 'ink' : 'dim', w: y ? 700 : 600 }); }
    for (const id in N) s += `<g key="${K.esc(id)}" ${K.btn('n', id, N[id].label, { on: id === cur })}>${K.node(id, N[id], g.P[id], { on: on[id] })}</g>`;
    s += `<g>${log.some((i) => this.E[i].b === this.s0) ? '' : K.ring(K.outline(N[this.s0], g.P[this.s0]), [0, 0])}${run[1]}</g>`;
    const q = d.ask[cur], more = `<button data-act="reset"${M ? '' : ' disabled'}>Start again</button>`;
    return K.svg(g.W, g.H, s, d.title || 'Decision') + `<div aria-live="polite" style="margin-top:16px"><div style="font-size:16px;font-weight:800;margin-bottom:8px">${K.rich(q ? q.q : N[cur].label)}</div><div class="row">${q ? this.E.map((e, i) => (e.a === cur ? `<button class="p" data-act="a" data-arg="${i}">${K.rich(e.label)}</button>` : '')).join('') : ''}${more}</div></div>` + K.nodeList(N, cur);
  }
});
}
