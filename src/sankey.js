{
const K = InlayKit;
const read = (f) => { const e = K.edge(f), v = parseFloat(e?.label); return e && Number.isFinite(v) && v > 0 ? { ...e, v } : null; };
K.def('sankey', class extends K.Base {
  static need = ['flows'];
  static check(d) {
    for (const f of d.flows) if (!read(f)) return `Cannot read ${JSON.stringify(f)}. Write "From>To: 30"`;
    const E = d.flows.map(read), go = (n, seen) => (seen.includes(n) ? [...seen, n] : E.filter((e) => e.a === n).map((e) => go(e.b, [...seen, n])).find(Boolean));
    for (const e of E) { const c = go(e.a, []); if (c) return `The flows loop: ${c.join(' > ')}.`; }
  }
  static hint = 'Point at a block or a band to follow it.';
  init(d) { this.E = d.flows.map(read); this.ids = [...new Set(this.E.flatMap((e) => [e.a, e.b]))]; }
  act(_, a) { this.st.sel = this.st.sel === a ? null : a; }
  view(d, w) {
    const E = this.E.map((e) => ({ ...e })), ids = this.ids, u = d.unit || '', rank = Object.fromEntries(ids.map((n) => [n, 0]));
    for (let k = 0; k < ids.length; k++) for (const e of E) rank[e.b] = Math.max(rank[e.b], rank[e.a] + 1);
    const deep = Math.max(...Object.values(rank));
    for (const n of ids) if (!E.some((e) => e.a === n)) rank[n] = deep;
    const val = (n) => Math.max(E.filter((e) => e.a === n).reduce((s, e) => s + e.v, 0), E.filter((e) => e.b === n).reduce((s, e) => s + e.v, 0));
    // A band that skips a column gets a place of its own in it, so it goes round the blocks there.
    const all = [...ids], size = Object.fromEntries(ids.map((n) => [n, val(n)])), links = [];
    E.forEach((e, i) => {
      e.via = [e.a];
      for (let r = rank[e.a] + 1; r < rank[e.b]; r++) { const n = `~${i}.${r}`; rank[n] = r; size[n] = e.v; all.push(n); e.via.push(n); }
      e.via.push(e.b);
      e.via.slice(1).forEach((n, j) => links.push({ e, j, a: e.via[j], b: n, v: e.v }));
    });
    const cols = Array.from({ length: deep + 1 }, (_, r) => all.filter((n) => rank[n] === r)), most = Math.max(...cols.map((c) => c.length)), gap = 26, H = Math.max(260, most * 62);
    const k = Math.min(...cols.map((c) => (H - gap * (c.length - 1)) / c.reduce((s, n) => s + size[n], 0))), bw = 14, P = {};
    const right = Math.max(...cols[deep].map((n) => Math.min(130, this.tw(n, 14, 700)))) + 10, X = (r) => (r * (w - right - bw)) / deep;
    const place = () => cols.forEach((c, r) => { let y = (H - c.reduce((s, n) => s + size[n] * k, 0) - gap * (c.length - 1)) / 2; for (const n of c) { P[n] = { x: X(r), y, h: size[n] * k }; y += P[n].h + gap; } });
    const mid = (n) => P[n].y + P[n].h / 2;
    const ports = () => { for (const n of all) for (const [me, you, y] of [['a', 'b', 'y0'], ['b', 'a', 'y1']]) { let at = P[n].y; for (const l of links.filter((l) => l[me] === n).sort((p, q) => mid(p[you]) - mid(q[you]))) { l[y] = at; at += l.v * k; } } };
    // bands that cross, weighted by the thinner of the two
    const cross = () => { let c = 0; links.forEach((p, i) => links.slice(i + 1).forEach((q) => { if (rank[p.a] === rank[q.a] && (p.y0 - q.y0) * (p.y1 - q.y1) < 0) c += Math.min(p.v, q.v); })); return c; };
    place(); ports();
    let best = cols.map((c) => [...c]), least = cross();
    for (let pass = 0; pass < 12 && least; pass++) {
      const [me, you, from, to] = pass % 2 ? ['a', 'b', 'y0', 'y1'] : ['b', 'a', 'y1', 'y0'];
      for (let j = 1; j <= deep; j++) {
        const c = cols[pass % 2 ? deep - j : j], pull = Object.fromEntries(c.map((n) => { const l = links.filter((l) => l[me] === n), v = l.reduce((s, l) => s + l.v, 0); return [n, v ? l.reduce((s, l) => s + (l[to] + (l.v * k) / 2) * l.v, 0) / v : mid(n)]; }));
        c.sort((a, b) => pull[a] - pull[b]);
        place(); ports();
      }
      const c = cross();
      if (c < least) { least = c; best = cols.map((c) => [...c]); }
    }
    best.forEach((c, r) => (cols[r] = c));
    place(); ports();
    const band = (e) => {
      const L = links.filter((l) => l.e === e), q = e.v * k, C = (x0, y0, x1, y1) => `C${[(x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1].map(K.r)}`, xy = (l) => [P[l.a].x + bw, l.y0, P[l.b].x, l.y1];
      let top = `M${xy(L[0]).slice(0, 2).map(K.r)}`, back = '';
      L.forEach((l, j) => { const [x0, y0, x1, y1] = xy(l); top += (j ? `L${K.r(x0)},${K.r(y0)}` : '') + C(x0, y0, x1, y1); back = `L${K.r(x1)},${K.r(y1 + q)}` + C(x1, y1 + q, x0, y0 + q) + back; });
      return top + back + 'Z';
    };
    const cur = this.hov ?? this.st.sel, hot = new Set(), near = new Set();
    if (cur?.startsWith('e')) { hot.add(+cur.slice(1)); near.add(E[+cur.slice(1)].a).add(E[+cur.slice(1)].b); }
    else if (cur) { const n = cur.slice(1); near.add(n); const go = (m, a, b) => E.forEach((e, i) => { if (e[a] === m && !hot.has(i + a)) { hot.add(i).add(i + a); near.add(e[b]); go(e[b], a, b); } }); go(n, 'a', 'b'); go(n, 'b', 'a'); }
    const col = (n) => d.colors?.[n] || 'gray';
    let s = '';
    E.forEach((e, i) => {
      const on = hot.has(i);
      s += `<path data-hov="e${i}" ${K.btn('n', 'e' + i, `${e.a} to ${e.b}: ${K.fmt(e.v, u)}`)} d="${band(e)}" style="fill:${on ? 'color-mix(in srgb,var(--lit) 42%,var(--bg))' : K.tint(col(e.a), 32)};stroke:var(--bg)" stroke-width="1.5"/>`;
    });
    for (const n of ids) {
      const p = P[n], end = rank[n] === deep, x = p.x + bw + 7, L = this.wrap(n, end ? 130 : Math.min(130, X(1) - X(0) - bw - 12), 14, 700);
      s += `<g data-hov="n${K.esc(n)}" ${K.btn('n', 'n' + n, `${n}: ${K.fmt(val(n), u)}`)}>${K.rect(p.x, p.y, bw, Math.max(2, p.h), near.has(n) ? 'var(--lit)' : K.col(col(n)), { r: 4 })}${K.T(x, p.y + p.h / 2 - 8, L, { w: 700, lh: 16 })}${K.T(x, p.y + p.h / 2 + 1 + L.length * 8, K.fmt(val(n), u), { z: 13, c: end ? 'dim' : 'ink' })}</g>`;
    }
    const e = cur?.startsWith('e') && E[+cur.slice(1)], tot = e && val(e.a);
    return K.svg(w, H + 4, s, d.title || 'Flows') + `<div aria-live="polite" style="margin-top:10px;min-height:1.5em">${e ? `<b>${K.esc(e.a)}</b> to <b>${K.esc(e.b)}</b>: ${K.fmt(e.v, u)}, ${Math.round((e.v / tot) * 100)}% of ${K.esc(e.a)}` : cur ? `<b>${K.esc(cur.slice(1))}</b>: ${K.fmt(val(cur.slice(1)), u)}` : `Total: ${K.fmt(cols[0].reduce((s, n) => s + val(n), 0), u)}`}</div>`;
  }
});
}
