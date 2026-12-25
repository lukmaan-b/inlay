// Layered graph layout shared by in-flow, in-impact and in-states.
if (!InlayKit.graph) {
const K = InlayKit;
K.graph = (el, ids, edges, w, size) => {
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
    for (const e of E) if (e.label) { const L = el.wrap(e.label, vert ? 120 : 104, 13); lab[e.i] = { L, w: Math.max(...L.map((l) => el.tw(l, 13))), h: L.length * 16 }; }
    // cross axis
    const pos = {}, gap = vert ? (slim ? 12 : 22) : 22;
    const labelled = Object.keys(lab).length;
    const sep = (a, b) => cs(a) / 2 + cs(b) / 2 + gap + (vert && labelled && (dummy(a) || dummy(b)) ? 18 : 0);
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
      const need = E.filter((e) => lab[e.i] && e.a !== e.b && Math.min(rank[e.a], rank[e.b]) <= r && Math.max(rank[e.a], rank[e.b]) > r).map((e) => (vert ? lab[e.i].h + 34 : lab[e.i].w + 36));
      c += thick[r] + (r < layers.length - 1 ? Math.max(vert ? 40 : 54, ...need) : 0);
    });
    const P = {};
    for (const n in pos) { const x = pos[n] - lo + 2, y = mid[rank[n]] + 2; P[n] = { ...(S[n] || { w: 0, h: 0 }), x: vert ? x : y, y: (vert ? y : x) + (loops ? 34 : 0) }; }
    // labels may stick out at the side of a vertical drawing
    return { P, lab, vert, W: (vert ? hi - lo : c) + 4, H: (vert ? c : hi - lo) + 4 + (loops ? 34 : 0) };
  };
  let g = lay(false);
  if (g.W > w || (g.W > w * 0.95 && w < 480)) { const v = lay(true); g = v.W <= w ? v : ((v) => (v.W < g.W ? v : g))(lay(true, true)); }
  const dx = Math.max(0, (Math.min(w, 780) - g.W) / 2);
  const { P, lab, vert } = g;
  for (const n in P) P[n].x += dx;
  g.W = Math.max(g.W + dx * 2, g.W);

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
      const n = P[e.a], y = n.y - n.h / 2, d = `M${n.x - 14},${y}C${n.x - 20},${y - 30} ${n.x + 20},${y - 30} ${n.x + 14},${y}`;
      const pts = Array.from({ length: 17 }, (_, i) => { const t = i / 16, u = 1 - t; return [n.x + u ** 3 * -14 + 3 * u * u * t * -20 + 3 * u * t * t * 20 + t ** 3 * 14, y - 30 * 3 * u * t]; });
      return { ...e, d, pts, ang: Math.PI / 2, lx: n.x + 22, ly: y - 18, la: 'start', L: lab[e.i]?.L, at: at(pts) };
    }
    const c = chain[e.i], p = c.map((n, j) => {
      const q = P[n], o = j === 0 ? off[e.i + '>'] : j === c.length - 1 ? off[e.i + '<'] : 0, s = j === 0 ? 1 : j === c.length - 1 ? -1 : 0;
      return vert ? [q.x + o, q.y + (s * q.h) / 2] : [q.x + (s * q.w) / 2, q.y + o];
    });
    if (back.has(e.i)) p.reverse();
    // stop short so that the arrowhead meets the box
    let d = `M${p[0].map(K.r)}`;
    const pts = [p[0]];
    for (let j = 1; j < p.length; j++) {
      const [a, b] = [p[j - 1], p[j]], c1 = vert ? [a[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, a[1]], c2 = vert ? [b[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, b[1]];
      d += `C${[...c1, ...c2, ...b].map(K.r)}`;
      for (let i = 1; i <= 14; i++) { const t = i / 14, u = 1 - t; pts.push([0, 1].map((m) => u ** 3 * a[m] + 3 * u * u * t * c1[m] + 3 * u * t * t * c2[m] + t ** 3 * b[m])); }
    }
    const f = back.has(e.i) ? -1 : 1, A = at(pts), r = { ...e, d, pts, ang: vert ? (f * Math.PI) / 2 : f > 0 ? 0 : Math.PI, at: A };
    const l = lab[e.i];
    if (l) {
      let x, y, ok;
      const side = vert ? l.w / 2 + 7 : l.h / 2 + 5;
      for (const o of [0, side, -side]) for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) if (!ok) { [x, y] = A(t); if (vert) x += o; else y += o; ok = !hit({ x: x - l.w / 2, y: y - l.h / 2, w: l.w, h: l.h }); }
      if (!ok) [x, y] = A(0.5);
      placed.push({ x: x - l.w / 2, y: y - l.h / 2, w: l.w, h: l.h });
      Object.assign(r, { lx: K.clamp(x, l.w / 2, Math.max(g.W - l.w / 2, l.w / 2)), ly: y, la: 'middle', L: l.L });
    }
    return r;
  });
  return { P, E: out, W: g.W, H: g.H, vert };
  function at(pts) {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const f = (t) => { const L = t * len.at(-1); let i = 1; while (i < len.length - 1 && len[i] < L) i++; const k = (L - len[i - 1]) / (len[i] - len[i - 1] || 1); return [0, 1].map((m) => pts[i - 1][m] + (pts[i][m] - pts[i - 1][m]) * k); };
    f.len = len.at(-1);
    return f;
  }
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
K.hop = (g, N, e, rev) => { const b = rev ? e.a : e.b, p = e.pts[0], q = e.pts.at(-1); return { d: e.d, len: e.at.len, rev, soft: e.soft, tip: rev ? [...p, e.ang + Math.PI] : [...q, e.ang], to: K.outline(N[b], g.P[b]), in: rev ? p : q, id: b }; };
// An arrow at rest or in play
K.wire = (e, c) => `<path d="${e.d}" fill="none" style="stroke:${K.col(c)}" stroke-width="2.4"${e.soft ? ` stroke-dasharray="${K.DASH.join(' ')}"` : ''}/>` + K.arrow(...e.pts.at(-1), e.ang, c);
K.nodeSize = (el, nodes) => (id, slim) => {
  const n = nodes[id], L = el.wrap(n.label, slim ? 82 : 128, 14, 700), q = n.kind === 'queue' ? 26 : n.kind === 'person' ? 20 : 0;
  const w = Math.max(slim ? 60 : 76, Math.max(...L.map((l) => el.tw(l, 14, 700))) + (slim ? 18 : 28) + q);
  return { w, h: L.length * 17 + (n.kind === 'store' ? 31 : 23), L };
};
K.nodes = (d) => Object.fromEntries(Object.entries(d.nodes).map(([k, v]) => [k, typeof v === 'string' ? { label: v } : { label: k, ...v }]));
// Text given for nodes is always listed in full; pointing at a node marks its line.
K.nodeList = (N, cur) => { const l = Object.entries(N).filter(([, n]) => n.text); return l.length ? `<ul class="dl">${l.map(([k, n]) => `<li class="${k === cur ? 'on' : ''}"><b>${K.esc(K.plain(n.label))}.</b> ${K.rich(n.text)}</li>`).join('')}</ul>` : ''; };
// A box with a coloured heading and rows under it, for tables and classes. rows: [html drawn at (left, middle, right), marked]
K.cardTop = (sub) => (sub ? 46 : 32);
K.cardH = (n, sub) => K.cardTop(sub) + (n ? n * 22 + 12 : 8);
K.cardY = (p, i, sub) => p.y - p.h / 2 + K.cardTop(sub) + 6 + (i + 0.5) * 22;
K.card = (p, { title, sub, hue, rows, act = 0 }) => {
  const l = p.x - p.w / 2, t = p.y - p.h / 2, r = l + p.w, hh = K.cardTop(sub);
  return K.rect(l, t, p.w, p.h, K.act(act), { r: 9 }) + `<path d="M${l},${t + hh}V${t + 9}a9,9 0 0 1 9,-9H${r - 9}a9,9 0 0 1 9,9V${t + hh}Z" style="fill:${K.tint(hue, 45)}"/>` + (sub ? K.T(l + 12, t + 14, sub, { z: 13 }) : '') + K.T(l + 12, t + (sub ? 31 : 16), title, { w: 800 }) + rows.map(([draw, on], i) => { const y = K.cardY(p, i, sub); return (on ? K.rect(l + 5, y - 11, p.w - 10, 22, 'color-mix(in srgb,var(--lit) 34%,var(--bg))') : '') + draw(l + 12, y, r - 12); }).join('');
};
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
// A path through points, level at both ends, and its length
K.curve = (p) => {
  let d = `M${p[0].map(K.r)}`, len = 0;
  for (let j = 1; j < p.length; j++) {
    const [a, b] = [p[j - 1], p[j]], m = (a[0] + b[0]) / 2;
    d += `C${[m, a[1], m, b[1], ...b].map(K.r)}`;
    for (let i = 1, q = a; i <= 16; i++) { const t = i / 16, u = 1 - t, n = [u ** 3 * a[0] + 3 * u * t * m + t ** 3 * b[0], (u ** 3 + 3 * u * u * t) * a[1] + (t ** 3 + 3 * u * t * t) * b[1]]; len += Math.hypot(n[0] - q[0], n[1] - q[1]); q = n; }
  }
  return { d, len };
};
}
