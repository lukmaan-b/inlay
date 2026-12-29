// Boxes inside named areas inside larger areas, with lines that go round the boxes. For in-packages and in-modules.
if (!InlayKit.regions) {
const K = InlayKit;
const HEAD = 34, SIDE = 14, STUB = 26, STEP = 10;
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const uniq = (l) => [...new Set(l.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
const inside = (r, x, y, m = 0) => x > r.l - m && x < r.r + m && y > r.t - m && y < r.b + m;
// areas: [{ id, name, hue, kids: [box id or area] }] or box ids, sizes: { box id: { w, h } }
// A line may join one row of a box to one row of another: `pa` and `pb` are how far those rows are below the middle. Lines with the same `key` may share a path.
// `fa` and `fb` fix the side such a line leaves and arrives on: 0 is right, 2 is left.
// `put` gives places that are already decided: { w, h, P: { box id: middle and size }, R: [{ c: area, middle and size }] }
K.regions = (el, areas, E, w, sizes, put) => {
  const root = { kids: areas }, home = {};
  const mark = (c, up) => c.kids.forEach((k) => (k.kids ? mark(k, [...up, k]) : (home[k] = up)));
  mark(root, []);
  const idOf = (k) => k.id || k, head = (c) => ({ n: el.tw(c.name || c.id, 14, 800), s: el.tw(c.name ? 'module' : 'package', 13, 600) });

  // ---- places: each area is laid out on its own, as wide or as narrow as suits the whole
  const memo = {};
  const arrange = (flip) => {
    const fit = (c, W) => {
      const has = {};
      for (const k of c.kids) for (const b of k.kids ? K.boxesIn(k) : [k]) has[b] = idOf(k);
      const seen = {}, L = [];
      for (const e of E) { const a = has[e.a], b = has[e.b]; if (!a || !b || a === b) continue; const q = seen[a + '>' + b]; if (!q) L.push((seen[a + '>' + b] = { a, b, label: e.label })); else if ((e.label || '').length > (q.label || '').length) q.label = e.label; }
      const kids = flip[c.id || ''] || c.kids;
      const opts = kids.map((k) => { if (!k.kids) return [{ ...sizes[k], P: { [k]: { ...sizes[k], x: sizes[k].w / 2, y: sizes[k].h / 2 } }, R: [] }]; const o = [1, 0.62, 0.42].map((f) => area(k, W * f)); return o.filter((v, i) => o.findIndex((u) => u.w === v.w && u.h === v.h) === i); });
      const join = (pick) => {
        const at = Object.fromEntries(kids.map((k, i) => [idOf(k), opts[i][pick[i]]])), g = K.graph(el, kids.map(idOf), L, W, (n) => ({ w: at[n].w, h: at[n].h }), 1);
        const l = Math.min(...kids.map((k) => g.P[idOf(k)].x - at[idOf(k)].w / 2)), t = Math.min(...kids.map((k) => g.P[idOf(k)].y - at[idOf(k)].h / 2)), P = {}, R = [];
        let ww = 0, hh = 0;
        for (const k of kids) { const n = idOf(k), o = at[n], x = g.P[n].x - o.w / 2 - l, y = g.P[n].y - o.h / 2 - t; ww = Math.max(ww, x + o.w); hh = Math.max(hh, y + o.h); for (const b in o.P) P[b] = { ...o.P[b], x: o.P[b].x + x, y: o.P[b].y + y }; for (const r of o.R) R.push({ ...r, x: r.x + x, y: r.y + y }); }
        return { w: ww, h: hh, P, R, bad: (ww > W + 1 ? 1e5 + ww * 10 : 0) + hh + ww / 50 };
      };
      let pick = kids.map(() => 0), best = join(pick);
      for (let j = 1; j < 3; j++) { const p = kids.map((_, i) => Math.min(j, opts[i].length - 1)), v = join(p); if (v.bad < best.bad) [pick, best] = [p, v]; }
      kids.forEach((_, i) => opts[i].forEach((_, j) => { if (j === pick[i] || opts[i].length < 2) return; const p = pick.map((q, n) => (n === i ? j : q)), v = join(p); if (v.bad < best.bad) [pick, best] = [p, v]; }));
      return best;
    };
    const order = (c) => (flip[c.id] || c.kids).map((k) => (k.kids ? order(k) : k)).join();
    const area = (c, W) => (memo[`${c.id}|${W}|${order(c)}`] ||= size(c, W));
    const size = (c, W) => {
      const f = fit(c, W - SIDE * 2), t = (c.t ||= head(c)), ww = Math.max(f.w, t.n + t.s + 8) + SIDE * 2, hh = f.h + HEAD + SIDE, dx = (ww - f.w) / 2, mv = (r) => ({ ...r, x: r.x + dx, y: r.y + HEAD });
      return { w: ww, h: hh, P: Object.fromEntries(Object.entries(f.P).map(([k, p]) => [k, mv(p)])), R: [{ c, x: ww / 2, y: hh / 2, w: ww, h: hh }, ...f.R.map(mv)] };
    };
    return fit(root, w);
  };
  // boxes with no line between them are put in the order of what they are joined to elsewhere
  const cost = (g) => { let n = g.bad > 1e5 ? 1e6 : 0; const s = E.filter((e) => e.a !== e.b).map((e) => [g.P[e.a], g.P[e.b]]), side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); s.forEach(([a, b], i) => { n += Math.hypot(a.x - b.x, a.y - b.y); for (const [c, d] of s.slice(0, i)) if (a !== c && a !== d && b !== c && b !== d && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n += 400; }); return n; };
  let flip = {}, F = put || arrange(flip), C = put ? 0 : cost(F);
  const all = [root, ...areas, ...areas.flatMap((a) => a.kids || [])].filter((c) => c.kids?.length > 1);
  for (const c of put ? [] : all) {
    const mean = (k, m) => { const B = new Set(k.kids ? K.boxesIn(k) : [k]), l = E.filter((e) => B.has(e.a) !== B.has(e.b)).map((e) => F.P[B.has(e.a) ? e.b : e.a][m]); return l.length ? l.reduce((a, b) => a + b) / l.length : 0; };
    for (const m of ['y', 'x']) { const f = { ...flip, [c.id || '']: [...c.kids].sort((a, b) => mean(a, m) - mean(b, m)) }, g = arrange(f), v = cost(g); if (v < C - 1) [flip, F, C] = [f, g, v]; }
  }
  const { P } = F, box = (p) => ({ l: p.x - p.w / 2, r: p.x + p.w / 2, t: p.y - p.h / 2, b: p.y + p.h / 2 });
  const cards = Object.values(P).map(box), R = F.R.map((r) => ({ ...r, ...box(r), id: r.c.id, sub: r.c.name ? 'module' : 'package', name: r.c.name || r.c.id }));
  R.forEach((r) => (r.hue = home[K.boxesIn(r.c)[0]][0].hue));
  const heads = R.map((r) => ({ id: r.id, l: r.l + SIDE, r: r.l + SIDE + r.c.t.n + r.c.t.s + 8, t: r.t + 8, b: r.t + 27 }));

  // ---- lines: the shortest way round the boxes and headings, with few turns, on right angles that are then rounded
  const lines = [], real = E.filter((e) => e.a !== e.b || e.pa != null).sort((e, f) => far(e) - far(f));
  function far(e) { return Math.hypot(P[e.a].x - P[e.b].x, P[e.a].y - P[e.b].y); }
  const port = (n, s, o = 0) => { const p = P[n], [x, y] = SIDES[s]; return [p.x + (x * p.w) / 2 + (x ? 0 : o), p.y + (y * p.h) / 2 + (y ? 0 : o)]; };
  const clear = (n) => { const h = heads.find((q) => q.id === home[n].at(-1)?.id), p = P[n]; return h && h.b > p.y - p.h / 2 - 20 ? Math.min(h.r + 13 - p.x, p.w / 2 - 12) : -p.w; };
  const out = (p, s, d = STUB) => [p[0] + SIDES[s][0] * d, p[1] + SIDES[s][1] * d];
  const room = w - F.w >= 36 ? 18 : 0;
  const find = (e, A, B) => {
    const xs = uniq([...Array.from({ length: Math.ceil((F.w + room * 2) / STEP) + 1 }, (_, i) => Math.min(i * STEP - room, F.w + room)), ...[...A, ...B].map((q) => q.at[0])]), ys = uniq([...Array.from({ length: Math.ceil((F.h + room * 2) / STEP) + 1 }, (_, i) => Math.min(i * STEP - room, F.h + room)), ...[...A, ...B].map((q) => q.at[1])]);
    const nx = xs.length, ny = ys.length, stop = new Uint8Array(nx * ny), dear = new Float32Array(nx * ny), ours = new Set([...home[e.a], ...home[e.b]]);
    const other = R.filter((r) => !ours.has(r.c));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = xs[i], y = ys[j], n = i * ny + j; stop[n] = cards.some((c) => inside(c, x, y, 11)) || heads.some((c) => inside(c, x, y, 5)); dear[n] = other.some((r) => inside(r, x, y)) ? 3 : 1; }
    const near = (v, l) => { let b = 0; l.forEach((q, i) => { if (Math.abs(q - v) < Math.abs(l[b] - v)) b = i; }); return b; };
    const node = (q) => near(q.at[0], xs) * ny + near(q.at[1], ys), D = new Float64Array(nx * ny * 4).fill(Infinity), from = new Int32Array(nx * ny * 4).fill(-1), heap = [];
    const push = (c, s) => { let i = heap.push([c, s]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const goal = new Map(), begin = {};
    for (const q of A) { const n = node(q); if (stop[n]) continue; const s = n * 4 + q.s; D[s] = 0; begin[s] = q; push(0, s); }
    for (const q of B) { const n = node(q); if (!stop[n]) goal.set(n * 4 + ((q.s + 2) % 4), q); }
    // what a step from (x, y) costs because of the lines and edges that are already there
    const extra = (x, y, u, v, flat, len) => {
      let c = 0;
      for (const [a, b, p, q, key] of lines) {
        if (e.key && key === e.key) continue;
        const f = Math.abs(b - q) < 0.1;
        if (f === flat) { if (flat ? Math.abs(b - y) < 9 && Math.max(x, u) > Math.min(a, p) && Math.min(x, u) < Math.max(a, p) : Math.abs(a - x) < 9 && Math.max(y, v) > Math.min(b, q) && Math.min(y, v) < Math.max(b, q)) c += len * 8; }
        else if (flat ? a > Math.min(x, u) && a <= Math.max(x, u) && y >= Math.min(b, q) && y <= Math.max(b, q) : b > Math.min(y, v) && b <= Math.max(y, v) && x >= Math.min(a, p) && x <= Math.max(a, p)) c += 40;
      }
      for (const r of R) if (flat ? (Math.abs(r.t - y) < 6 || Math.abs(r.b - y) < 6) && Math.max(x, u) > r.l && Math.min(x, u) < r.r : (Math.abs(r.l - x) < 6 || Math.abs(r.r - x) < 6) && Math.max(y, v) > r.t && Math.min(y, v) < r.b) c += len * 2;
      return c;
    };
    let end = -1;
    while (heap.length) {
      const [c, s] = pop();
      if (c > D[s]) continue;
      if (goal.has(s)) { end = s; break; }
      const dir = s & 3, n = s >> 2, i = Math.floor(n / ny), j = n % ny;
      for (let t = 0; t < 4; t++) {
        if (t === (dir + 2) % 4) continue;
        if (t !== dir) { const k = n * 4 + t, v = c + 55; if (v < D[k]) { D[k] = v; from[k] = s; push(v, k); } continue; }
        const a = i + SIDES[t][0], b = j + SIDES[t][1];
        if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const m = a * ny + b;
        if (stop[m]) continue;
        const len = Math.abs(xs[a] - xs[i]) + Math.abs(ys[b] - ys[j]), v = c + len * dear[m] + extra(xs[i], ys[j], xs[a], ys[b], t % 2 === 0, len), k = m * 4 + t;
        if (v < D[k]) { D[k] = v; from[k] = s; push(v, k); }
      }
    }
    if (end < 0) return null;
    const pts = [], last = goal.get(end);
    let s = end;
    while (from[s] >= 0) { pts.push([xs[Math.floor((s >> 2) / ny)], ys[(s >> 2) % ny]]); s = from[s]; }
    const first = begin[s];
    pts.push([...first.at]);
    pts.reverse();
    return { sa: first.s, sb: last.s, pts: tidy([first.p, ...pts, last.p]) };
  };
  const tidy = (l) => l.filter((p, i) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.2).filter((p, i, m) => !i || i === m.length - 1 || Math.abs((p[0] - m[i - 1][0]) * (m[i + 1][1] - p[1]) - (p[1] - m[i - 1][1]) * (m[i + 1][0] - p[0])) > 0.5);
  const four = (n, o, d, f) => (o != null ? (f == null ? [0, 2] : [f]).map((s) => { const p = port(n, s, o); return { s, p, at: out(p, s, d) }; }) : sides4(n));
  const sides4 = (n) => SIDES.map((_, s) => { const p = port(n, s, s === 3 ? Math.max(0, clear(n)) : 0); return { s, p, at: out(p, s) }; });
  const keep = (r, key) => { for (let i = 1; i < r.pts.length; i++) lines.push([...r.pts[i - 1], ...r.pts[i], key]); };
  // first every line finds the sides it wants, then the lines that share a side are spread along it
  const way = {}, sides = {};
  for (const e of real) { const r = find(e, four(e.a, e.pa, 14, e.fa), four(e.b, e.pb, STUB, e.fb)); if (r) keep(r, e.key); way[e.i ??= E.indexOf(e)] = r || { sa: 0, sb: 2 }; }
  for (const e of real) { const r = way[e.i]; if (e.pa != null) continue; for (const [n, s, o] of [[e.a, r.sa, 'a'], [e.b, r.sb, 'b']]) { const m = P[o === 'a' ? e.b : e.a]; (sides[n + '|' + s] ||= []).push({ e, o, n, s, v: s % 2 ? m.x : m.y }); } }
  for (const k in sides) { const l = sides[k].sort((a, b) => a.v - b.v), p = P[l[0].n], up = l[0].s % 2, gap = l.length > 1 ? Math.min(up ? 32 : 22, ((up ? p.w : p.h) * 0.62) / (l.length - 1)) : 0; l.forEach((q, i) => { const mid = (i - (l.length - 1) / 2) * gap, least = q.s === 3 ? clear(q.n) : -1e3; way[q.e.i]['o' + q.o] = least > -p.w && -((l.length - 1) / 2) * gap < least ? Math.min(p.w / 2 - 10, least + i * Math.min(gap, 16)) : mid; way[q.e.i]['n' + q.o] = l.length; }); }
  for (const e of real) {
    // two boxes that face each other get a straight line where one fits
    const r = way[e.i], a = P[e.a], b = P[e.b], m = r.sa % 2 ? 'x' : 'y', z = m === 'x' ? 'w' : 'h';
    if (e.pa != null || (r.sa + 2) % 4 !== r.sb) continue;
    const lo = Math.max(a[m] - a[z] / 2 + 16, b[m] - b[z] / 2 + 16, r.sa === 3 ? a.x + clear(e.a) : -1e9, r.sb === 3 ? b.x + clear(e.b) : -1e9), hi = Math.min(a[m] + a[z] / 2, b[m] + b[z] / 2) - 11, want = r.na > 1 ? a[m] + r.oa : r.nb > 1 ? b[m] + r.ob : (lo + hi) / 2;
    if (lo > hi || want < lo || want > hi || (r.na > 1 && r.nb > 1)) continue;
    r.oa = want - a[m]; r.ob = want - b[m];
  }
  lines.length = 0;
  const pass = (n, s, o, d) => { const p = port(n, s, o); return [{ s, p, at: out(p, s, d) }]; };
  const routes = real.map((e) => { const r = way[e.i], f = find(e, pass(e.a, r.sa, e.pa ?? r.oa, e.pa != null ? 14 : STUB), pass(e.b, r.sb, e.pb ?? r.ob)) || find(e, four(e.a, e.pa, 14), four(e.b, e.pb)) || { sa: r.sa, sb: r.sb, pts: [port(e.a, r.sa, e.pa), port(e.b, r.sb, e.pb)] }; keep(f, e.key); return { e, ...f }; });

  const grow = (q) => cards.some((c) => inside(c, ...q, 7)) || heads.some((c) => inside(c, ...q, 4));
  const draw = ({ e, sa, sb, pts }) => {
    const S = [pts[0]], n = pts.length;
    let d = `M${pts[0].map(K.r)}`;
    const cubic = (a, b, c, z) => Array.from({ length: 24 }, (_, i) => { const t = (i + 1) / 24, u = 1 - t; return [0, 1].map((m) => u ** 3 * a[m] + 3 * u * u * t * b[m] + 3 * u * t * t * c[m] + t ** 3 * z[m]); });
    // two turns make one smooth curve, if that touches nothing
    if (n === 4 && (sa + 2) % 4 === sb) {
      const m = sa % 2, a = pts[0], z = pts[3], f = Math.sign(z[m] - a[m]), p = [...a], q = [...z];
      p[m] += f * (e.up ? 24 : 0); q[m] -= f * (e.up ? 0 : 24);
      const h = (p[m] + q[m]) / 2, b = [...p], c = [...q];
      b[m] = c[m] = h;
      const l = cubic(p, b, c, q);
      if (Math.sign(q[m] - p[m]) === f && Math.abs(q[m] - p[m]) > 30 && !l.some((v) => grow(v) && Math.abs(v[m] - a[m]) > 8 && Math.abs(v[m] - z[m]) > 8)) return { d: `${d}L${p.map(K.r)}C${[...b, ...c, ...q].map(K.r)}L${z.map(K.r)}`, S: [a, p, ...l, z].filter((v, i, w) => !i || Math.hypot(v[0] - w[i - 1][0], v[1] - w[i - 1][1]) > 0.1) };
    }
    for (let i = 1; i < n - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.max(2, Math.min(18, i === 1 ? la - (e.up ? 22 : 6) : la / 2, i === n - 2 ? lc - (e.up ? 6 : 22) : lc / 2));
      const p = b.map((v, m) => v - ((v - a[m]) / la) * r), q = b.map((v, m) => v + ((c[m] - v) / lc) * r);
      d += `L${p.map(K.r)}Q${[...b, ...q].map(K.r)}`;
      S.push(p);
      for (let t = 1; t <= 6; t++) S.push([0, 1].map((m) => (1 - t / 6) ** 2 * p[m] + 2 * (1 - t / 6) * (t / 6) * b[m] + (t / 6) ** 2 * q[m]));
    }
    S.push(pts.at(-1));
    return { d: d + `L${pts.at(-1).map(K.r)}`, S };
  };
  const out2 = routes.map((r) => { const { d, S } = draw(r), at = K.along(S), [p, q] = S.slice(-2); return { ...r.e, d, pts: S, at, len: at.len, tip: [...q, Math.atan2(q[1] - p[1], q[0] - p[0])] }; });

  // ---- labels: beside their line, where they cover the least
  const taken = [...cards, ...heads], free = Math.max(0, (w - F.w) / 2) + 3, lo = -free, hi = F.w + free;
  for (const r of out2) {
    if (!r.label) continue;
    const L = el.wrap(r.label, 104, 13, 700), lw = Math.max(...L.map((l) => el.tw(l, 13, 700))), lh = L.length * 16;
    let best = Infinity;
    for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) {
      const c = r.at(t), a = r.at(Math.max(0, t - 0.02)), b = r.at(Math.min(1, t + 0.02)), flat = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
      for (const o of [-1, 1]) for (const more of [0, -3, 6, 14]) {
        const x = c[0] + (flat ? 0 : o * (lw / 2 + 9 + more)), y = c[1] + (flat ? o * (lh / 2 + 7 + more) : 0), q = { l: x - lw / 2, r: x + lw / 2, t: y - lh / 2, b: y + lh / 2 };
        const hit = taken.filter((s) => q.l < s.r + 3 && q.r > s.l - 3 && q.t < s.b + 2 && q.b > s.t - 2).length, on = out2.reduce((n, s) => n + samples(s).filter((v) => inside(q, ...v, 3)).length, 0);
        const cut = R.filter((s) => (q.l < s.r && q.r > s.l && q.t < s.b && q.b > s.t) && !(q.l >= s.l + 2 && q.r <= s.r - 2 && q.t >= s.t + 2 && q.b <= s.b - 2)).length;
        const beside = out2.some((s) => s !== r && samples(s).some((v) => inside(q, ...v, 12)));
        const v = hit * 1000 + (beside ? 60 : 0) + (q.l < lo || q.r > hi || q.t < -room || q.b > F.h + room ? 500 : 0) + on * 14 + cut * 45 + Math.abs(more) + Math.abs(t - 0.5) * 20 + (o > 0 ? 2 : 0);
        if (v < best) { best = v; Object.assign(r, { lx: x, ly: y, la: 'middle', L, halo: on ? 1 : 0, q }); }
      }
    }
    taken.push(r.q);
  }
  function samples(s) { return (s._s ||= Array.from({ length: Math.ceil(s.len / 5) + 1 }, (_, i) => s.at(Math.min(1, (i * 5) / s.len)))); }

  // ---- everything moved to where it is drawn
  const ys = out2.flatMap((r) => [...r.pts.map((p) => p[1]), ...(r.q ? [r.q.t, r.q.b] : [])]), top = Math.max(2, 4 - Math.min(0, ...ys)), H = Math.max(F.h, ...ys) + top + 4, W = Math.max(F.w, Math.min(w, 780)), dx = (W - F.w) / 2;
  const mv = (p) => ({ ...p, x: p.x + dx, y: p.y + top }), M = {};
  const fill = (r) => K.tint(r.hue, r.sub === 'module' ? 30 : 13);
  const Z = R.map((r) => ({ ...mv(r), l: r.l + dx, r: r.r + dx, t: r.t + top, b: r.b + top }));
  for (const z of Z) M[z.id] = M['/' + z.id] = z;
  const shift = (d) => { let i = 0; return d.replace(/-?[\d.]+/g, (v) => K.r(+v + (i++ % 2 ? top : dx))); };
  return {
    P: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, mv(p)])), R: M, W, H,
    E: out2.map((r) => { const pts = r.pts.map((p) => [p[0] + dx, p[1] + top]); return { ...r, d: shift(r.d), pts, at: K.along(pts), tip: [r.tip[0] + dx, r.tip[1] + top, r.tip[2]], lx: r.lx + dx, ly: r.ly + top }; }),
    under: (x, y) => { const z = Z.findLast((r) => inside(r, x, y)); return z && fill(z); },
    back: (cur) => Z.map((z) => `<g key="/${K.esc(z.id)}" data-hov="/${K.esc(z.id)}" ${K.btn('n', '/' + z.id, `${z.sub} ${z.name}`, { on: cur === '/' + z.id })}>` + K.rect(z.l, z.t, z.w, z.h, fill(z), { r: 9 }) + K.T(z.l + SIDE, z.t + 17, z.name, { w: 800 }) + K.T(z.l + SIDE + z.c.t.n + 6, z.t + 17, z.sub, { z: 13, c: 'dim' }) + '</g>').join(''),
  };
};
K.boxesIn = (c) => c.kids.flatMap((k) => (k.kids ? K.boxesIn(k) : [k]));
}
