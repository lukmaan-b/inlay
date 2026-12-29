// Layered graph layout shared by in-flow, in-impact and in-states.
if (!InlayKit.graph) {
const K = InlayKit;
// Where a line through points is, from 0 to 1 of its length
const at = (K.along = (pts) => {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const f = (t) => { const L = t * len.at(-1); let i = 1; while (i < len.length - 1 && len[i] < L) i++; const k = (L - len[i - 1]) / (len[i] - len[i - 1] || 1); return [0, 1].map((m) => pts[i - 1][m] + (pts[i][m] - pts[i - 1][m]) * k); };
  f.len = len.at(-1);
  return f;
});
// `bare` gives only the places, without lines
K.graph = (el, ids, edges, w, size, bare) => {
  // Break cycles, rank by longest path, then add a dummy per rank a long edge crosses.
  const E = edges.map((e, i) => ({ ...e, i })), real = E.filter((e) => e.a !== e.b);
  const seen = {}, back = new Set();
  const dfs = (n) => { seen[n] = 1; for (const e of real) if (e.a === n) { if (seen[e.b] === 1) back.add(e.i); else if (!seen[e.b]) dfs(e.b); } seen[n] = 2; };
  const hasIn = new Set(real.map((e) => e.b));
  [...ids.filter((n) => !hasIn.has(n)), ...ids].forEach((n) => seen[n] || dfs(n));
  const dir = (e) => (back.has(e.i) ? [e.b, e.a] : [e.a, e.b]);
  const rank = Object.fromEntries(ids.map((n) => [n, 0]));
  for (let k = 0; k < ids.length; k++) for (const e of real) { const [a, b] = dir(e); if (rank[b] < rank[a] + 1) rank[b] = rank[a] + 1; }
  for (const n of ids) { const out = real.filter((e) => dir(e)[0] === n), inn = real.some((e) => dir(e)[1] === n); if (!inn && out.length) rank[n] = Math.min(...out.map((e) => rank[dir(e)[1]])) - 1; }
  const base = Math.min(...ids.map((n) => rank[n]));
  const layers = [];
  const put = (n, r) => (layers[r] ||= []).push(n);
  for (const n of ids) put(n, (rank[n] -= base));
  const links = [], chain = {};
  for (const e of real) {
    const [a, b] = dir(e), c = [a];
    for (let r = rank[a] + 1; r < rank[b]; r++) { const id = `~${e.i}.${r}`; rank[id] = r; put(id, r); c.push(id); }
    c.push(b);
    chain[e.i] = c;
    for (let j = 1; j < c.length; j++) links.push([c[j - 1], c[j]]);
  }
  for (let r = 0; r < layers.length; r++) layers[r] ||= [];
  // Order each layer by the average position of its neighbours; keep the order with fewest crossings.
  const up = {}, dn = {};
  for (const [a, b] of links) { (dn[a] ||= []).push(b); (up[b] ||= []).push(a); }
  const idx = {}, index = () => layers.forEach((l) => l.forEach((n, i) => (idx[n] = i)));
  const cross = () => { index(); let c = 0; for (let i = 0; i < links.length; i++) for (let j = i + 1; j < links.length; j++) { const [a, b] = links[i], [p, q] = links[j]; if (rank[a] === rank[p] && (idx[a] - idx[p]) * (idx[b] - idx[q]) < 0) c++; } return c; };
  let best = layers.map((l) => [...l]), bc = cross();
  for (let k = 0; k < 10 && bc; k++) {
    const nb = k % 2 ? dn : up, order = k % 2 ? layers.map((_, i) => layers.length - 1 - i) : layers.map((_, i) => i);
    for (const r of order) { index(); const m = (n) => (nb[n] ? nb[n].reduce((s, x) => s + idx[x], 0) / nb[n].length : idx[n]); layers[r] = layers[r].map((n) => [m(n), idx[n], n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]); }
    const c = cross();
    if (c < bc) { bc = c; best = layers.map((l) => [...l]); }
  }
  best.forEach((l, i) => (layers[i] = l));
  index();

  const lay = (vert, slim) => {
    const S = {}, dummy = (n) => n[0] === '~';
    const cs = (n) => (dummy(n) ? 12 : vert ? S[n].w : S[n].h), rs = (n) => (dummy(n) ? 0 : vert ? S[n].h : S[n].w);
    for (const n of ids) S[n] = size(n, slim);
    const lab = {};
    for (const e of E) if (e.label) { const L = el.wrap(e.label, vert ? (w < 480 ? 70 : 120) : 104, 13, 700); lab[e.i] = { L, w: Math.max(...L.map((l) => el.tw(l, 13, 700))), h: L.length * 16 }; }
    // cross axis
    const pos = {}, gap = vert ? (slim ? 12 : 22) : 22;
    const labelled = Object.keys(lab).length;
    const sep = (a, b) => cs(a) / 2 + cs(b) / 2 + gap + (vert && labelled && (dummy(a) || dummy(b)) ? (slim ? 18 : 48) : 0);
    for (const l of layers) l.forEach((n, i) => (pos[n] = i ? pos[l[i - 1]] + sep(l[i - 1], n) : 0));
    for (const l of layers) { const m = l.length ? (pos[l[0]] + pos[l.at(-1)]) / 2 : 0; l.forEach((n) => (pos[n] -= m)); }
    for (let k = 0; k < 24; k++) {
      const order = k % 2 ? [...layers].reverse() : layers;
      for (const l of order) {
        const want = l.map((n) => { const q = k % 2 ? dn[n] || up[n] : up[n] || dn[n]; return q ? q.reduce((s, x) => s + pos[x], 0) / q.length : pos[n]; });
        const p = [];
        want.forEach((v, i) => (p[i] = i ? Math.max(v, p[i - 1] + sep(l[i - 1], l[i])) : v));
        const off = p.reduce((s, v, i) => s + v - want[i], 0) / (p.length || 1);
        l.forEach((n, i) => (pos[n] = p[i] - off));
      }
    }
    const lo = Math.min(...Object.keys(pos).map((n) => pos[n] - cs(n) / 2)), hi = Math.max(...Object.keys(pos).map((n) => pos[n] + cs(n) / 2));
    // rank axis: leave room for the labels between two layers
    const mid = [], thick = layers.map((l) => Math.max(0, ...l.map(rs)));
    let c = 0;
    const loops = E.some((e) => e.a === e.b);
    layers.forEach((l, r) => {
      mid[r] = c + thick[r] / 2;
      const need = E.filter((e) => lab[e.i] && e.a !== e.b && Math.min(rank[e.a], rank[e.b]) <= r && Math.max(rank[e.a], rank[e.b]) > r).map((e) => (vert ? lab[e.i].h + 48 : lab[e.i].w + 44));
      c += thick[r] + (r < layers.length - 1 ? Math.max(vert ? 52 : 60, ...need) : 0);
    });
    // room for a line that returns to its own box, and for labels above a line
    const P = {}, top = Math.max(loops ? 36 : 0, vert ? 0 : Math.max(0, ...Object.values(lab).map((l) => l.h)) + 8 - Math.min(...ids.map((n) => S[n].h)) / 2);
    for (const n in pos) { const x = pos[n] - lo + 2, y = mid[rank[n]] + 2; P[n] = { ...(S[n] || { w: 0, h: 0 }), x: vert ? x : y, y: (vert ? y : x) + top }; }
    // labels may stick out at the side of a vertical drawing
    return { P, lab, vert, W: (vert ? hi - lo : c) + 4, H: (vert ? c : hi - lo) + 4 + top };
  };
  let g = lay(false);
  if (g.W > w || (g.W > w * 0.95 && w < 480)) { const v = lay(true); g = v.W <= w ? v : ((v) => (v.W < g.W ? v : g))(lay(true, true)); }
  const dx = Math.max(0, (Math.min(w, 780) - g.W) / 2);
  const { P, lab, vert } = g;
  for (const n in P) P[n].x += dx;
  g.W = Math.max(g.W + dx * 2, g.W);
  if (bare) return g;

  // Spread the ends of edges along the side they arrive at.
  const ports = {};
  for (const e of real) {
    const c = chain[e.i];
    (ports[c[0] + '>'] ||= []).push({ e, o: P[c[1]] });
    (ports[c.at(-1) + '<'] ||= []).push({ e, o: P[c.at(-2)] });
  }
  const off = {};
  for (const k in ports) {
    const n = P[k.slice(0, -1)], span = (vert ? n.w : n.h) * 0.62, l = ports[k].sort((a, b) => (vert ? a.o.x - b.o.x : a.o.y - b.o.y) || a.e.i - b.e.i);
    const s = l.length > 1 ? Math.min(vert ? 36 : 20, span / (l.length - 1)) : 0;
    l.forEach((p, i) => (off[p.e.i + k.slice(-1)] = (i - (l.length - 1) / 2) * s));
  }
  const placed = ids.map((n) => ({ x: P[n].x - P[n].w / 2 - 2, y: P[n].y - P[n].h / 2 - 2, w: P[n].w + 4, h: P[n].h + 4 }));
  const hit = (b) => placed.some((q) => b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y);
  const out = E.map((e) => {
    if (e.a === e.b) {
      const n = P[e.a], y = n.y - n.h / 2, d = `M${n.x - 14},${y}v-20a14,14 0 0 1 28,0v20`;
      const pts = [[n.x - 14, y], ...Array.from({ length: 13 }, (_, i) => [n.x - 14 * Math.cos((i / 12) * Math.PI), y - 20 - 14 * Math.sin((i / 12) * Math.PI)]), [n.x + 14, y]], A = at(pts);
      return { ...e, d, pts, tip: [n.x + 14, y, Math.PI / 2], len: A.len, lx: n.x + 26, ly: y - 22, la: 'start', L: lab[e.i]?.L, at: A };
    }
    const c = chain[e.i], p = c.map((n, j) => {
      const q = P[n], o = j === 0 ? off[e.i + '>'] : j === c.length - 1 ? off[e.i + '<'] : 0, s = j === 0 ? 1 : j === c.length - 1 ? -1 : 0;
      return vert ? [q.x + o, q.y + (s * q.h) / 2] : [q.x + (s * q.w) / 2, q.y + o];
    });
    // nearly straight becomes straight
    const m = vert ? 0 : 1;
    if (p.length < 3 && Math.abs(p[0][m] - p[1][m]) < 9) p[0][m] = p[1][m] = (p[0][m] + p[1][m]) / 2;
    if (back.has(e.i)) p.reverse();
    // the last stretch is straight, so that the arrowhead sits straight on it
    // (the head of an `up` edge is at its start)
    const [y, z] = e.up ? [p[1], p[0]] : p.slice(-2), k = vert ? 1 : 0;
    p.splice(e.up ? 1 : -1, 0, z.map((v, m) => (m === k ? v - Math.sign(v - y[m]) * 24 : v)));
    let d = `M${p[0].map(K.r)}`;
    const pts = [p[0]];
    for (let j = 1; j < p.length; j++) {
      const [a, b] = [p[j - 1], p[j]], c1 = vert ? [a[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, a[1]], c2 = vert ? [b[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, b[1]];
      d += `C${[...c1, ...c2, ...b].map(K.r)}`;
      for (let i = 1; i <= 20; i++) { const t = i / 20, u = 1 - t; pts.push([0, 1].map((m) => u ** 3 * a[m] + 3 * u * u * t * c1[m] + 3 * u * t * t * c2[m] + t ** 3 * b[m])); }
    }
    const f = back.has(e.i) ? -1 : 1, A = at(pts);
    return { ...e, d, pts, tip: [...pts.at(-1), vert ? (f * Math.PI) / 2 : f > 0 ? 0 : Math.PI], len: A.len, at: A };
  });
  // Labels go beside their line, on the outer side, where they cover the least. On the line is the last resort.
  const RW = Math.max(g.W, vert ? Math.min(w, 780) : 0);
  for (const r of out) {
    const l = r.a !== r.b && lab[r.i], A = r.at;
    if (!l) continue;
    const [p, q] = [r.pts[0], r.pts.at(-1)], m = vert ? 0 : 1, way = Math.sign(Math.round(q[m] - p[m])) || (vert ? 1 : -1);
    let best = Infinity, x, y;
    for (const o of [way, -way, 0]) for (const more of o ? [0, 8, 18] : [0]) for (const t of [0.45, 0.35, 0.55, 0.25, 0.65]) {
      const c = A(t);
      c[m] += o * ((vert ? l.w : l.h) / 2 + (vert ? 9 : 8) + more);
      const b = { x: c[0] - l.w / 2, y: c[1] - l.h / 2, w: l.w, h: l.h }, over = (s) => s.pts.filter((v) => v[0] > b.x - 4 && v[0] < b.x + b.w + 4 && v[1] > b.y - 3 && v[1] < b.y + b.h + 3).length;
      const cost = (hit(b) ? 1000 : 0) + (b.x < 0 || b.x + b.w > RW || b.y < 0 || b.y + b.h > g.H ? 500 : 0) + out.reduce((n, s) => n + (s === r && !o ? 0 : over(s) * 12), 0) + (o === way ? 0 : o ? 4 : 60) + more / 3 + Math.abs(t - 0.45) * 12;
      if (cost < best) { best = cost; [x, y] = c; }
    }
    placed.push({ x: x - l.w / 2, y: y - l.h / 2, w: l.w, h: l.h });
    Object.assign(r, { lx: K.clamp(x, l.w / 2, Math.max(RW - l.w / 2, l.w / 2)), ly: y, la: 'middle', L: l.L });
  }
  return { P, E: out, W: RW, H: g.H, vert };
};
// A labelled box. kind: store, queue, person, external
K.node = (id, n, p, o = {}) => {
  const { x, y, w, h } = p, l = x - w / 2, t = y - h / 2, ext = n.kind === 'external', f = K.act(o.on || 0, n.color ? K.tint(n.color, 26) : ext ? 'var(--bg)' : 'var(--box)'), dk = `color-mix(in srgb,var(--mix) 26%,${o.fill || f})`;
  const st = `style="fill:${o.fill || f}"`;
  let shape = K.rect(l, t, w, h, o.fill || f, { r: 9, s: ext ? 'var(--rest)' : '', sw: 2.4, dash: ext ? K.DASH.join(' ') : '' });
  if (n.kind === 'store') shape = `<path d="M${l},${t + 7}a${w / 2},7 0 0 1 ${w},0v${h - 14}a${w / 2},7 0 0 1 ${-w},0Z" ${st}/><ellipse cx="${x}" cy="${t + 7}" rx="${w / 2}" ry="7" style="fill:${dk}"/>`;
  if (n.kind === 'queue') shape += [10, 17, 24].map((d) => `<path d="M${l + w - d},${t}v${h}" style="stroke:var(--bg)" stroke-width="2" fill="none"/>`).join('');
  if (n.kind === 'person') shape += `<g style="fill:var(--dim)"><circle cx="${l + 20}" cy="${y - 5}" r="4.5"/><path d="M${l + 12},${y + 9}a8,7 0 0 1 16,0Z"/></g>`;
  const dy = n.kind === 'store' ? 5 : 0;
  const lx = n.kind === 'queue' ? x - 11 : n.kind === 'person' ? x + 10 : x;
  return shape + K.T(lx, y + dy, p.L, { a: 'middle', w: 700, lh: 17, c: o.ink });
};
// The outline of that box, and one movement along an edge, for K.trace
K.outline = (n, { x, y, w, h }) => { const l = x - w / 2, t = y - h / 2; return n.kind === 'store' ? K.canPts(l, t, w, h) : K.boxPts(l, t, w, h, 9); };
K.hop = (g, N, e, rev) => {
  const b = rev ? e.a : e.b, p = e.pts[0], q = e.pts.at(-1), k = Math.min(1, 16 / e.len), [x, y] = e.at.call && (rev || e.up) ? e.at(rev ? k : 1 - k) : [], turn = ([m, n]) => [m, n, Math.atan2(n - y, m - x)];
  return { d: e.d, len: e.len, rev, soft: e.soft, tip: x == null ? e.tip : turn(rev ? p : q), far: rev && e.tip, to: K.outline(N[b], g.P[b]), in: rev ? p : q, id: b };
};
K.nodeSize = (el, nodes) => (id, slim) => {
  const n = nodes[id], L = el.wrap(n.label, slim ? 82 : 128, 14, 700), q = n.kind === 'queue' ? 26 : n.kind === 'person' ? 20 : 0;
  const w = Math.max(slim ? 60 : 76, Math.max(...L.map((l) => el.tw(l, 14, 700))) + (slim ? 18 : 28) + q);
  return { w, h: L.length * 17 + (n.kind === 'store' ? 31 : 23), L };
};
K.nodes = (d) => Object.fromEntries(Object.entries(d.nodes).map(([k, v]) => [k, typeof v === 'string' ? { label: v } : { label: k, ...v }]));
// Text given for nodes is always listed in full; pointing at a node marks its line.
K.nodeList = (N, cur) => { const l = Object.entries(N).filter(([, n]) => n.text); return l.length ? `<ul class="dl">${l.map(([k, n]) => `<li class="${k === cur ? 'on' : ''}"><b>${K.esc(K.plain(n.label))}.</b> ${K.rich(n.text)}</li>`).join('')}</ul>` : ''; };
// "path" in a step, such as "a>b>c". `ok(a, b)` says whether two are joined.
K.pathErr = (steps, ids, ok) => {
  for (const s of steps || []) for (const p of [].concat(s.path || [])) {
    const l = p.split('>').map((x) => x.trim());
    for (let i = 0; i < l.length; i++) {
      if (!ids.includes(l[i])) return `"${l[i]}" in the path "${p}" is not defined. Defined: ${ids.join(', ')}`;
      if (i && !ok(l[i - 1], l[i])) return `The path "${p}" goes from ${l[i - 1]} to ${l[i]}, but nothing joins them.`;
    }
  }
};
K.pathLen = (step) => Math.max(0, ...[].concat(step?.path || []).map((p) => p.split('>').length - 1));
K.walk = (el, step, hop) => {
  const M = K.pathLen(step), t = M && el.a('p' + el.visit, M, K.HOP * M, el.visit ? 0 : M, true);
  return [].concat(step?.path || []).map((p) => p.split('>').map((x) => x.trim())).filter((l) => l.length > 1).map((l) => K.trace(l.slice(1).map((b, i) => hop(l[i], b)), Math.min(t, l.length - 1)));
};
}
