// Class boxes and the lines between them, for in-classes and in-packages.
if (!InlayKit.Uml) {
const K = InlayKit;
const HUE = { class: 'green', abstract: 'orange', interface: 'purple' };
const isA = (l) => /^(extends|implements|is an?)\b/.test(l);
const bare = (m) => String(m).replace(/^[-+#]\s*/, '').split(/[(:]/)[0].trim();
const read = (d) => Object.fromEntries(Object.entries(d.classes).map(([k, v]) => [k, Array.isArray(v) ? { kind: 'class', has: v } : { kind: 'class', has: [], ...v }]));
K.Uml = class extends K.Base {
  static check(d, more = {}) {
    const C = read(d), ids = Object.keys(C), e = K.edgeErr(d.links, ids, 'links');
    if (e) return e;
    for (const [k, c] of Object.entries(C)) if (!HUE[c.kind]) return `"${c.kind}" is not a kind of class (${k}). Use: class, abstract, interface.`;
    for (const s of d.steps || []) for (const o of [].concat(s.on || [])) if (!more[o]) { const i = o.indexOf('.'), c = i < 0 ? o : o.slice(0, i), m = o.slice(i + 1); if (!C[c] || (i >= 0 && !C[c].has.some((x) => bare(x) === bare(m)))) return `"${o}" in a step is not a class or a member of one.`; }
    return K.pathErr(d.steps, ids, (a, b) => d.links.some((l) => { const q = K.edge(l); return (q.a === a && q.b === b) || (q.a === b && q.b === a); }));
  }
  static hint = (d) => (d.steps?.length > 1 ? '' : 'Point at a class to see what it is joined to.');
  // parents are laid out before their children, so those links are given to the layout the other way round
  // where everything goes, and what `cur` is joined to; in-packages has its own
  layout(ids, w, size) { return K.graph(this, ids, this.E, w, size); }
  joined(e, cur) { return e.a === cur || e.b === cur; }
  init(d) { this.C = read(d); this.E = d.links.map(K.edge).map((e) => (isA(e.label) ? { ...e, a: e.b, b: e.a, up: 1 } : e)); }
  act(n, id) { this.st.sel = this.st.sel === id ? null : id; }
  onstep() { this.st.sel = null; }
  span(i) { return K.HOP * K.pathLen(this._d.steps[i]); }
  // members a class gets from the classes above it, nearest first
  inherits(id) { const own = new Set(this.C[id].has.map(bare)), seen = new Set([id]), out = [], go = (c) => this.E.filter((e) => e.up && e.b === c && !seen.has(e.a)).forEach((e) => { seen.add(e.a); if (this.C[e.a].kind !== 'interface') { const l = this.C[e.a].has.filter((m) => !own.has(bare(m))); l.forEach((m) => own.add(bare(m))); if (l.length) out.push([e.a, l]); } go(e.a); }); go(id); return out; }
  list(cur) {
    const got = Object.keys(this.C).map((id) => [id, this.inherits(id)]).filter((x) => x[1].length);
    return got.length ? `<ul class="dl">${got.map(([id, l]) => `<li class="${cur === id ? 'on' : ''}"><b>${K.esc(id)}</b> also has ${l.map(([p, m]) => `${m.map((x) => `<code>${K.esc(x)}</code>`).join(', ')} from ${K.esc(p)}`).join(', and ')}.</li>`).join('')}</ul>` : '';
  }
  view(d, w) {
    const C = this.C, ids = Object.keys(C), sub = (id) => (C[id].kind === 'class' ? '' : C[id].kind), step = d.steps?.[this.step], cur = this.hov ?? this.st.sel, on = new Set(cur ? [cur] : [].concat(step?.on || []));
    const size = (id) => ({ w: Math.max(84, this.tw(id, 14, 800), ...C[id].has.map((m) => this.mw(m, 13, 700))) + 26, h: K.cardH(C[id].has.length, sub(id)) });
    const N = Object.fromEntries(ids.map((k) => [k, {}])), g = this.layout(ids, w, size), P = g.P, under = (x, y) => g.under?.(x, y) || 'var(--bg)';
    // the hollow head of "extends" and "implements", at the parent
    const hollow = (e, c) => {
      const [x, y] = e.pts[0], q = e.at(Math.min(1, 16 / e.len)), a = Math.atan2(y - q[1], x - q[0]), p = (q, z, b = 6.5) => `${K.r(x - Math.cos(a) * b + Math.cos(a + q) * z)},${K.r(y - Math.sin(a) * b + Math.sin(a + q) * z)}`;
      return `<path d="M${p(0, 0, 0)}L${p(0, 0, 9)}" style="stroke:${under(x - Math.cos(a) * 5, y - Math.sin(a) * 5)}" stroke-width="6"/><path d="M${p(0, 0)}L${p(2.62, 14)}L${p(-2.62, 14)}Z" style="fill:var(--bg);stroke:${K.col(c)}" stroke-width="${c === 'lit' ? 3.4 : 2.4}" stroke-linejoin="round"/>`;
    };
    const run = cur ? [] : K.walk(this, step, (a, b) => { const f = g.E.find((e) => e.a === a && e.b === b), e = f || g.E.find((e) => e.a === b && e.b === a); const h = K.hop(g, N, e, !f), [x, y, r] = h.tip; return { ...h, under: under(x - Math.cos(r) * 5, y - Math.sin(r) * 5), ...(e.up && { bare: 1, ...(!f && { stop: 17, cap: hollow(e, 'lit') }) }) }; });
    const steps = [].concat(step?.path || []).flatMap((p) => { const l = p.split('>').map((x) => x.trim()); return l.slice(1).map((b, i) => [l[i], b]); });
    const near = (e) => (cur ? this.joined(e, cur) : steps.some(([a, b]) => (e.a === a && e.b === b) || (e.a === b && e.b === a)));
    let s = g.back?.(cur) || '';
    for (const e of [...g.E].sort((a, b) => near(a) - near(b))) { const c = near(e) ? 'ink' : 'rest'; s += e.up ? K.wire({ ...e, tip: null }, c) + hollow(e, c) : K.wire(e, c); }
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    for (const e of g.E) if (e.L) s += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: e.halo ?? 1, lh: 16, c: near(e) ? 'ink' : 'dim', w: near(e) ? 700 : 600 });
    const kin = new Set(g.E.filter(near).flatMap((e) => (cur ? [e.a, e.b] : [])));
    for (const id of ids) {
      const act = Math.max(on.has(id) || kin.has(id) ? 1 : 0, ...run.map((r) => r[2][id] || 0));
      s += `<g key="${K.esc(id)}" data-hov="${K.esc(id)}" ${K.btn('n', id, `${C[id].kind} ${id}`, { on: this.st.sel === id })}>` + K.card(P[id], { title: id, sub: sub(id), hue: HUE[C[id].kind], act, base: g.under && 'var(--bg)', rows: C[id].has.map((m) => { const hit = [...on].some((o) => o.startsWith(id + '.') && bare(o.slice(id.length + 1)) === bare(m)); return [(l, y) => K.T(l, y, m, { mono: 1, z: 13, w: hit ? 700 : 600 }), hit]; }) }) + '</g>';
    }
    s += `<g>${[...on].map((o) => P[o] || g.R?.[o]).filter(Boolean).map((p) => K.ring(K.outline({}, p), [0, 0])).join('')}${run.map((r) => r[1]).join('')}</g>`;
    return K.svg(g.W, g.H, s, d.title || 'Classes') + (d.steps?.length > 1 ? '' : this.list(cur));
  }
};
}
