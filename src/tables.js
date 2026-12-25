{
const K = InlayKit;
const HUES = ['orange', 'green', 'purple', 'gray'];
// "id* integer", "customer_id integer > customers.id"
const col = (s) => { const [l, to] = String(s).split('>').map((x) => x.trim()), [n, ...type] = l.split(/\s+/), key = n.endsWith('*'); return { name: key ? n.slice(0, -1) : n, key, type: type.join(' '), to }; };
const refs = (d) => { const T = Object.fromEntries(Object.entries(d.tables).map(([k, v]) => [k, v.map(col)])), R = []; for (const [t, c] of Object.entries(T)) for (const q of c) if (q.to) { const [a, ca] = q.to.split('.'); R.push({ a, ca, b: t, cb: q.name }); } return [T, R]; };
K.def('tables', class extends K.Base {
  static need = ['tables'];
  static check(d) {
    const [T, R] = refs(d), names = Object.keys(T);
    for (const r of R) if (!T[r.a]?.some((c) => c.name === r.ca)) return `"${r.b}.${r.cb}" refers to "${r.a}.${r.ca || ''}", which does not exist. Write it as "column > table.column".`;
    for (const s of d.steps || []) for (const o of [].concat(s.on || [])) { const [t, c] = o.split('.'); if (!T[t] || (c && !T[t].some((q) => q.name === c))) return `"${o}" in a step is not a table or a column.`; }
    return K.pathErr(d.steps, names, (a, b) => R.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)));
  }
  static hint = (d) => (d.steps?.length > 1 ? '' : 'Point at a table or a column to see what it is joined to.');
  init(d) { [this.T, this.R] = refs(d); }
  act(n, id) { this.st.sel = this.st.sel === id ? null : id; }
  onstep() { this.st.sel = null; }
  span(i) { return K.HOP * K.pathLen(this._d.steps[i]); }
  view(d, w) {
    const T = this.T, R = this.R, ids = Object.keys(T), step = d.steps?.[this.step], cur = this.hov ?? this.st.sel, mark = new Set(cur ? [cur] : [].concat(step?.on || []));
    const wide = (id, types) => Math.max(this.tw(id, 14, 800), ...T[id].map((c) => 32 + this.mw(c.name, 13, 700) + (types && c.type ? this.tw(c.type, 13) + 18 : 0))) + 26;
    let types = true, bulges, W;
    let g = K.graph(this, ids, R.map((r) => ({ a: r.a, b: r.b, label: 'one or many' })), w, (id) => ({ w: wide(id, 1), h: K.cardH(T[id].length) })), P = g.P;
    const rowY = (t, c) => K.cardY(P[t], T[t].findIndex((q) => q.name === c));
    // each line runs from the column that refers to the column it refers to
    const link = () => { W = g.W; bulges = 0; return R.map((r, i) => {
      const a = P[r.b], b = P[r.a], ya = rowY(r.b, r.cb), yb = rowY(r.a, r.ca), f = Math.sign(b.x - a.x);
      if (!g.vert && r.a !== r.b && Math.abs(b.x - a.x) > (a.w + b.w) / 2 + 20) {
        const x = a.x + (f * a.w) / 2, z = b.x - (f * b.w) / 2, via = Object.keys(P).filter((k) => k.startsWith(`~${i}.`)).map((k) => [P[k].x, P[k].y]).sort((p, q) => f * (p[0] - q[0]));
        return { ...r, i, f, x, y: ya, end: [z, yb], tip: [z, yb, f > 0 ? 0 : Math.PI], ...K.curve([[x, ya], [x + f * 36, ya], ...via, [z - f * 30, yb], [z, yb]]) };
      }
      const x = a.x + a.w / 2, z = b.x + b.w / 2, lo = Math.min(ya, yb), hi = Math.max(ya, yb), far = Math.max(...ids.map((k) => P[k]).filter((p) => p.y - p.h / 2 < hi && p.y + p.h / 2 > lo).map((p) => p.x + p.w / 2)) + 42 + 10 * bulges++, s = Math.sign(yb - ya) || 1;
      W = Math.max(W, far + 4);
      return { ...r, i, f: 1, x, y: ya, end: [z, yb], tip: [z, yb, Math.PI], d: `M${K.r(x)},${ya}H${K.r(far - 8)}q8,0 8,${s * 8}V${yb - s * 8}q0,${s * 8} -8,${s * 8}H${K.r(z)}`, len: far - x + (far - z) + Math.abs(yb - ya) - 14, side: 1 };
    }); };
    let L = g.vert ? null : link();
    if (!L || W > w) {
      // no room side by side: one column, with every line in the free space on its right
      const most = w - 46 - 10 * R.length, need = (t) => Math.max(...ids.map((id) => wide(id, t)));
      types = need(1) <= most;
      const cw = Math.min(need(types), most);
      let y = 2;
      P = {}; for (const id of ids) { const h = K.cardH(T[id].length); P[id] = { x: 2 + cw / 2, y: y + h / 2, w: cw, h }; y += h + 24; }
      g = { P, W: cw + 4, H: y - 22, vert: true };
      L = link();
    }
    const box = (t) => K.boxPts(P[t].x - P[t].w / 2, P[t].y - P[t].h / 2, P[t].w, P[t].h, 9);
    const run = cur ? [] : K.walk(this, step, (a, b) => { const q = L.find((r) => r.b === a && r.a === b), r = q || L.find((r) => r.a === a && r.b === b); return { d: r.d, len: r.len, rev: !q, tip: q ? r.tip : [r.x, r.y, r.f > 0 ? Math.PI : 0], to: box(b), in: q ? r.end : [r.x, r.y], id: b }; });
    const joins = new Set([].concat(step?.path || []).flatMap((p) => p.split('>').map((x) => x.trim()).slice(1).map((b, i) => { const a = p.split('>')[i].trim(); return L.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)).i; })));
    const near = (r) => (cur ? [r.a, r.b, `${r.a}.${r.ca}`, `${r.b}.${r.cb}`].includes(cur) : joins.has(r.i) || (mark.has(`${r.a}.${r.ca}`) && mark.has(`${r.b}.${r.cb}`)));
    const rows = new Set(mark); L.filter(near).forEach((r) => rows.add(`${r.a}.${r.ca}`).add(`${r.b}.${r.cb}`));
    let s = '';
    for (const r of [...L].sort((a, b) => near(a) - near(b))) { const c = near(r) ? 'ink' : 'rest'; s += `<path d="${r.d}" fill="none" style="stroke:${K.col(c)}" stroke-width="2.4"/>` + K.arrow(...r.tip, c); }
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    for (const r of L) { const c = near(r) ? 'ink' : 'dim'; s += K.T(r.x + r.f * 5, r.y - 11, 'many', { z: 13, halo: 1, c, a: r.f > 0 ? 'start' : 'end' }) + K.T(r.end[0] + (r.side ? 1 : -r.f) * 5, r.end[1] - 13, 'one', { z: 13, halo: 1, c, a: r.side || r.f < 0 ? 'start' : 'end' }); }
    ids.forEach((id, k) => {
      const act = Math.max(mark.has(id) ? 1 : 0, ...run.map((r) => r[2][id] || 0));
      s += `<g key="${K.esc(id)}" data-hov="${K.esc(id)}" ${K.btn('n', id, `Table ${id}`, { on: this.st.sel === id })}>` + K.card(P[id], { title: id, hue: HUES[k % 4], act, rows: T[id].map((c) => { const n = `${id}.${c.name}`, on = rows.has(n); return [(l, y, r) => `<g data-hov="${K.esc(n)}">` + K.rect(l - 12, y - 11, P[id].w, 22, 'transparent') + K.T(l, y, c.key ? 'PK' : c.to ? 'FK' : '', { z: 13, c: 'dim' }) + K.T(l + 30, y, c.name, { mono: 1, z: 13, w: on || c.key ? 700 : 600 }) + (types && c.type ? K.T(r, y, c.type, { z: 13, a: 'end', c: 'dim' }) : '') + '</g>', on]; }) }) + '</g>';
    });
    s += `<g>${[...mark].filter((m) => P[m]).map((m) => K.ring(box(m), [0, 0])).join('')}${run.map((r) => r[1]).join('')}</g>`;
    return K.svg(W, g.H, s, d.title || 'Tables') + (d.steps?.length > 1 ? '' : `<ul class="dl">${L.map((r) => `<li class="${cur && near(r) ? 'on' : ''}"><b>${K.esc(`${r.b}.${r.cb}`)}</b> holds the ${K.esc(r.ca)} of one row in ${K.esc(r.a)}. Many rows in ${K.esc(r.b)} can hold the same one.</li>`).join('')}</ul>`);
  }
});
}
