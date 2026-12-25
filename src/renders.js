{
const K = InlayKit;
const flat = (tree) => { const N = [], E = [], go = (k, v, p) => { const id = String(N.length); N.push(k); if (p != null) E.push({ a: p, b: id }); if (Array.isArray(v)) v.forEach((x) => (x && typeof x === 'object' ? Object.entries(x).forEach(([a, b]) => go(a, b, id)) : go(String(x), null, id))); else if (v && typeof v === 'object') Object.entries(v).forEach(([a, b]) => go(a, b, id)); }; for (const [k, v] of Object.entries(tree)) go(k, v); return { N, E }; };
K.def('renders', class extends K.Base {
  static need = ['tree'];
  static check(d) {
    if (typeof d.tree !== 'object' || Object.keys(d.tree).length !== 1) return '"tree" must have exactly one root, such as {"App":{"List":["Row","Row"]}}.';
    const { N } = flat(d.tree), has = (n) => (N.includes(n) ? null : `"${n}" is not a component in "tree".`);
    for (const n of [...(d.memo || []), ...(d.start ? [d.start] : [])]) if (has(n)) return has(n);
    for (const p of d.passes || []) { const e = K.edge(p); if (!e) return `Cannot read ${JSON.stringify(p)} in "passes". Write "App>List".`; if (has(e.a) || has(e.b)) return has(e.a) || has(e.b); }
  }
  static hint = (d) => 'Click a component to change its state.' + (d.memo ? ' Switch memo on or off underneath.' : '');
  init(d) { const { N, E } = flat(d.tree); this.N = N; this.E = E; this.P = (d.passes || []).map(K.edge); this.st.on = {}; this.st.n = N.map(() => 0); this.st.sel = null; if (d.start) this.fire(N.indexOf(d.start)); this.visit = 0; }
  fire(i) { this.st.sel = i; this.R = this.spread(i); this.R.done.forEach((id) => this.st.n[id]++); this.visit++; this.emit({ changed: this.N[i], renders: this.R.done.size }); }
  // who renders when component i changes its state: everything under it, except below a memo whose props stayed the same
  spread(i) {
    const done = new Set([String(i)]), skip = new Set(), ways = [], kids = (id) => this.E.filter((e) => e.a === id).map((e) => e.b);
    const go = (id, way) => { const next = kids(id).filter((k) => { const n = this.N[k]; if (this.st.on[n] && !this.P.some((p) => p.a === this.N[i] && p.b === n)) { skip.add(k); return false; } return true; }); next.forEach((k) => done.add(k)); if (!next.length && way.length) ways.push(way); next.forEach((k) => go(k, [...way, [id, k]])); };
    go(String(i), []);
    return { done, skip, ways };
  }
  act(n, a) { if (n === 'memo') { this.st.on[a] = !this.st.on[a]; if (this.st.sel != null) { this.R = this.spread(this.st.sel); this.visit = 0; } } else if (n === 'zero') { this.st.n = this.N.map(() => 0); this.st.sel = null; this.R = null; } else this.fire(+a); }
  view(d, w) {
    const { N, E, R } = this, ids = N.map((_, i) => String(i)), memo = (id) => this.st.on[N[id]], sel = this.st.sel;
    const say = (id) => (+id === sel ? 'state changed' : R?.done.has(id) ? 'rendered' : R?.skip.has(id) ? 'skipped' : '');
    const size = (id, slim) => ({ w: Math.max(slim ? 62 : 84, this.tw(N[id], 14, 800), this.tw(+id === 0 || !slim ? 'state changed' : 'rendered', 13)) + (slim ? 12 : 22), h: 48 });
    let g = K.graph(this, ids, E, w, size);
    const list = g.W > w, at = Object.fromEntries(ids.map((k) => [k, {}]));
    if (list) {
      // not enough width: an indented list, one component to a row
      const deep = (id) => { const e = E.find((q) => q.b === id); return e ? deep(e.a) + 1 : 0; }, bw = Math.max(...N.map((n) => this.tw(n, 14, 800))) + this.tw('state changed', 13) + 34, P = Object.fromEntries(ids.map((id, i) => [id, { x: 2 + deep(id) * 34 + bw / 2, y: 20 + i * 44, w: bw, h: 34 }]));
      g = { P, W: Math.max(...ids.map((id) => P[id].x)) + bw / 2 + 2, H: ids.length * 44 - 4, E: E.map((e) => { const a = P[e.a], b = P[e.b], x = a.x - bw / 2 + 14, y = a.y + 17, z = b.x - bw / 2; return { ...e, d: `M${x},${y}V${b.y}H${z}`, pts: [[x, y], [z, b.y]], tip: [z, b.y, 0], len: b.y - y + z - x, at: {} }; }) };
    }
    const M = R ? Math.max(1, ...R.ways.map((q) => q.length)) : 1, key = this.visit, t = this.a('w' + key, M, K.HOP * M, key ? 0 : M, true);
    const run = (R?.ways || []).map((q) => K.trace(q.map(([a, b]) => K.hop(g, at, g.E.find((e) => e.a === a && e.b === b))), Math.min(t, q.length)));
    let s = '';
    for (const e of g.E) s += K.wire(e, 'rest');
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    for (const id of ids) {
      const p = g.P[id], me = +id === sel, act = Math.max(0, ...run.map((r) => r[2][id] || 0)), l = p.x - p.w / 2, tp = p.y - p.h / 2, off = R?.skip.has(id), word = me || off || act ? say(id) : '';
      s += `<g key="${id}" ${K.btn('go', id, `Change the state of ${N[id]}`)}>` + K.rect(l, tp, p.w, p.h, me ? K.tint('orange', 55) : K.act(act, memo(id) ? K.tint('purple', 34) : 'var(--box)'), { r: 9 }) + (list ? K.T(l + 12, p.y, N[id], { w: me || act >= 1 ? 800 : 700 }) + K.T(l + p.w - 12, p.y, word || (memo(id) ? 'memo' : ''), { a: 'end', z: 13 }) + '</g>' : K.T(p.x, p.y - (word || memo(id) ? 9 : 0), N[id], { a: 'middle', w: me || act >= 1 ? 800 : 700 }) + (word || memo(id) ? K.T(p.x, p.y + 11, this.tw(word) > p.w - 8 ? 'changed' : word || 'memo', { a: 'middle', z: 13 }) : '') + '</g>');
    }
    const ring = sel != null ? K.ring(K.outline({}, g.P[sel]), [0, 0]) : '', m = d.memo || [];
    const text = R ? `**${R.done.size} of ${N.length}** components rendered because ${N[sel]} changed.${R.skip.size ? ` ${[...new Set([...R.skip].map((k) => N[k]))].join(' and ')} ${R.skip.size > 1 ? 'were' : 'was'} skipped, with everything below.` : ''}${m.filter((n) => this.st.on[n] && [...R.done].some((k) => N[k] === n && +k !== sel) && this.P.some((p) => p.a === N[sel] && p.b === n)).map((n) => ` Memo did not help ${n}, because ${N[sel]} passes its state to it.`).join('')}` : 'Nothing has changed yet.';
    return K.svg(g.W, g.H, s + `<g>${ring}${run.map((r) => r[1]).join('')}</g>`, d.title || 'Renders') + `<div aria-live="polite" style="margin-top:14px">${K.rich(text)}</div>` + (m.length ? `<div class="row" style="margin-top:10px">${m.map((n) => `<button class="pk" data-act="memo" data-arg="${K.esc(n)}" aria-pressed="${!!this.st.on[n]}">memo(${K.esc(n)}) ${this.st.on[n] ? 'on' : 'off'}</button>`).join('')}</div>` : '');
  }
});
}
