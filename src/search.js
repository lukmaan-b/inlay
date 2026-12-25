{
const K = InlayKit;
const WAYS = [['breadth', 'Breadth-first'], ['depth', 'Depth-first'], ['shortest', 'Shortest path']];
const edge = (s) => { const m = String(s).match(/^\s*(.+?)\s*([->])\s*([^:]+?)\s*(?::\s*([\d.]+)\s*)?$/); return m && { a: m[1], b: m[3], one: m[2] === '>', n: +(m[4] || 1), w: m[4] }; };
// Runs the search and keeps every step: what was taken, what is waiting, what is done.
const solve = (start, goal, near, way) => {
  const dist = { [start]: 0 }, prev = {}, done = new Set(), S = [{ done: new Set(), wait: [start], dist: { ...dist }, prev: {} }];
  let wait = [start];
  while (wait.length) {
    let i = 0;
    if (way === 'depth') i = wait.length - 1;
    if (way === 'shortest') wait.forEach((n, j) => { if (dist[n] < dist[wait[i]]) i = j; });
    const [n] = wait.splice(i, 1), add = [], better = [];
    if (done.has(n)) continue;
    done.add(n);
    if (n !== goal) for (const [m, c] of near(n)) {
      const v = dist[n] + c;
      if (done.has(m)) continue;
      if (way === 'breadth' ? m in dist : way === 'shortest' && v >= (dist[m] ?? Infinity)) continue;
      if (way === 'depth') wait = wait.filter((q) => q !== m);
      (m in dist ? better : add).push(m);
      dist[m] = v; prev[m] = n;
      if (!wait.includes(m)) wait.push(m);
    }
    S.push({ now: n, done: new Set(done), wait: [...wait], dist: { ...dist }, prev: { ...prev }, add, better });
    if (n === goal) break;
  }
  const last = S.at(-1), route = [];
  if (last.now === goal) for (let n = goal; n != null; n = prev[n]) route.unshift(n);
  last.end = 1; last.route = route;
  return S;
};
K.def('search', class extends K.Base {
  static keys = 'grid edges from to method';
  static check(d) {
    if (d.method && !WAYS.some((m) => m[0] === d.method)) return `"${d.method}" is not a method. Use: breadth, depth, shortest.`;
    if (d.grid) { const t = d.grid.join(''); for (const c of 'SE') if (t.split(c).length !== 2) return `"grid" needs exactly one ${c} (${c === 'S' ? 'the start' : 'the end'}).`; if (d.grid.some((r) => r.length !== d.grid[0].length)) return 'Every row of "grid" must be the same length.'; const m = t.match(/[^SE.#1-9]/); return m && `"${m[0]}" is not allowed in "grid". Use . for open, # for a wall, S, E, or 1 to 9 for the cost of a square.`; }
    if (!d.edges) return 'Give either "grid" or "edges".';
    const ids = new Set(); for (const s of d.edges) { const e = edge(s); if (!e) return `Cannot read ${JSON.stringify(s)}. Write "A-B: 4", or "A>B: 4" for one way.`; ids.add(e.a).add(e.b); }
    for (const k of ['from', 'to']) if (!ids.has(d[k])) return `"${k}" must be one of: ${[...ids].join(', ')}.`;
  }
  static hint = (d) => (d.grid ? 'Choose a method, then press Play. Click a square to add or remove a wall.' : 'Choose a method, then press Next to follow it.');
  init(d) { this.st.way = d.method || 'breadth'; if (d.grid) { this.G = d.grid.map((r) => [...r]); this.pace = 260; } else { this.E = d.edges.map(edge); this.ids = [...new Set([d.from, ...this.E.flatMap((e) => [e.a, e.b])])]; } this.go(); }
  go() {
    const d = this._d;
    if (d.grid) {
      const G = this.G, find = (c) => { const r = G.findIndex((q) => q.includes(c)); return `${r},${G[r].indexOf(c)}`; }, cost = (c) => (c === '#' || c == null ? 0 : +c || 1);
      this.goal = find('E');
      this.S = solve(find('S'), this.goal, (n) => { const [r, c] = n.split(',').map(Number); return [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].map(([y, x]) => [`${y},${x}`, cost(G[y]?.[x])]).filter((q) => q[1]); }, this.st.way);
    } else { this.goal = d.to; this.S = solve(d.from, d.to, (n) => this.E.flatMap((e) => (e.a === n ? [[e.b, e.n]] : e.b === n && !e.one ? [[e.a, e.n]] : [])), this.st.way); }
  }
  count() { return this.S?.length || 0; }
  span() { return this._d.grid ? 0 : K.HOP; }
  texts() {
    const grid = this._d.grid, why = { breadth: 'which has waited longest', depth: 'which was added last', shortest: 'the nearest one waiting' }[this.st.way], list = (l) => l.map((n) => `**${n}**`).join(' and ');
    return this.S.map((s) => {
      if (!s.now) return grid ? 'Only the start is waiting.' : `Only **${s.wait[0]}** is waiting.`;
      if (s.end && !s.route.length) return 'Nothing is left waiting, so the end cannot be reached.';
      if (s.end) return grid ? `Reached the end. The route costs ${s.dist[s.now]}, after looking at ${s.done.size} squares.` : `Take **${s.now}**, ${why}. That is the end. The route is ${s.route.join(', ')}, with a length of ${s.dist[s.now]}.`;
      return grid ? `Take the square ${{ breadth: 'that has waited longest', depth: 'that was added last', shortest: 'nearest to the start' }[this.st.way]}. It is ${s.dist[s.now]} from the start.` : `Take **${s.now}**, ${why}, ${s.dist[s.now]} from the start. ${s.add.length ? `${list(s.add)} ${s.add.length > 1 ? 'are' : 'is'} now waiting.` : s.better.length && this.st.way === 'shortest' ? '' : 'It leads nowhere new.'}${s.better.length && this.st.way === 'shortest' ? ` A shorter way to ${list(s.better)} was found.` : ''}`;
    });
  }
  act(n, a) {
    const end = this._i === this.S.length - 1;
    if (n === 'way') this.st.way = a;
    else { const [r, c] = a.split(',').map(Number), v = this.G[r][c]; if (v === 'S' || v === 'E') return; this.G[r][c] = v === '#' ? '.' : '#'; }
    this.go(); this.visit++;
    this._i = n === 'way' && !end ? 0 : Math.min(this._i, this.S.length - 1);
    if (end) this._i = this.S.length - 1;
  }
  view(d, w) {
    const s = this.S[this.step], fill = (n) => (n === s.now && !s.end ? 'var(--tint)' : s.done.has(n) ? K.tint('green', 34) : s.wait.includes(n) ? K.tint('orange', 50) : 'var(--box)');
    const top = `<div style="margin-bottom:12px">${K.seg('way', WAYS, this.st.way, 'Method')}</div><div class="lg"><span><i class="sw" style="--c:${K.tint('orange', 50)}"></i>waiting</span><span><i class="sw" style="--c:${K.tint('green', 34)}"></i>done</span><span>number: distance from the start</span></div>`;
    if (d.grid) {
      const G = this.G, z = Math.min(44, (w - 4) / G[0].length), mid = (n) => { const [r, c] = n.split(',').map(Number); return [2 + (c + 0.5) * z, 2 + (r + 0.5) * z]; };
      let o = '';
      G.forEach((row, r) => row.forEach((c, k) => {
        const n = `${r},${k}`, [x, y] = mid(n), wall = c === '#', name = c === 'S' ? 'Start' : c === 'E' ? 'End' : '', v = n in s.dist && c !== 'S' && !(s.route?.includes(n) && n !== s.now) ? s.dist[n] : '';
        o += `<g key="${n}" ${K.btn('w', n, name || `${wall ? 'Wall' : 'Open'}, row ${r + 1}, column ${k + 1}`)}>` + K.rect(x - z / 2 + 1, y - z / 2 + 1, z - 2, z - 2, wall ? 'var(--rest)' : fill(n)) + (+c > 1 ? K.T(x - z / 2 + 5, y - z / 2 + 10, `×${c}`, { z: 13, c: 'dim' }) : '') + (z > 26 || name ? K.T(x, y + (+c > 1 ? 6 : 0), name && z > 38 && c === 'S' ? 'Start' : name && v === '' ? (z > 38 ? 'End' : name[0]) : v, { z: 13, a: 'middle', w: name ? 800 : 600 }) : '') + '</g>';
      }));
      if (s.now && !s.end) { const [x, y] = mid(s.now); o += K.ring(K.boxPts(x - z / 2 + 1, y - z / 2 + 1, z - 2, z - 2, 4), [0, 0]); }
      const len = ((s.route?.length || 1) - 1) * z, u = this.a('g' + (s.end ? this.visit : '-'), s.end ? 1 : 0, K.DRAW, this.visit ? 0 : 1);
      if (s.end && len) o += K.beam('M' + s.route.map((n) => mid(n).map(K.r)).join('L'), z * 0.42, z * 0.42 + (len - z * 0.84) * u);
      return top + K.svg(G[0].length * z + 4, G.length * z + 4, o, d.title || 'Search');
    }
    const N = Object.fromEntries(this.ids.map((n) => [n, { label: n }])), plain = K.nodeSize(this, N), g = K.graph(this, this.ids, this.E.map((e) => ({ ...e, label: e.w })), w, (n, sl) => { const q = plain(n, sl); return { ...q, w: Math.max(56, q.w), h: 46 }; });
    // the arrow from the point it was reached from, in the direction of travel
    const hop = (a, b) => { const f = g.E.find((e) => e.a === a && e.b === b), e = f || g.E.find((e) => e.a === b && e.b === a), h = K.hop(g, N, e, !f); return e.one ? h : { ...h, tip: null, bare: 1 }; };
    const hops = s.end ? s.route.slice(1).map((n, i) => hop(s.route[i], n)) : s.prev[s.now] ? [hop(s.prev[s.now], s.now)] : [], t = this.a('n' + this.visit, hops.length || 1, (hops.length || 1) * (s.end ? K.DRAW / (hops.length || 1) : K.HOP), this.visit ? 0 : hops.length || 1, true);
    const run = hops.length ? K.trace(hops, t) : ['', s.now ? K.ring(K.outline(N[s.now], g.P[s.now]), [0, 0]) : '', {}];
    let o = '';
    for (const e of g.E) { const used = s.prev[e.b] === e.a || (s.prev[e.a] === e.b && !e.one); o += `<path d="${e.d}" fill="none" style="stroke:var(--${used ? 'ink' : 'rest'})" stroke-width="2.4"/>` + (e.one ? K.arrow(...e.pts.at(-1), e.ang, used ? 'ink' : 'rest') : ''); }
    o += `<g>${run[0]}</g>`;
    for (const e of g.E) if (e.L) o += K.T(e.lx, e.ly, e.L, { a: e.la, z: 13, halo: 1, w: 700 });
    for (const n of this.ids) { const p = g.P[n]; o += `<g key="${K.esc(n)}">` + K.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, fill(n), { r: 9 }) + K.T(p.x, p.y + (n in s.dist ? -9 : 0), n, { a: 'middle', w: 700 }) + (n in s.dist ? K.T(p.x, p.y + 10, K.num(s.dist[n]), { a: 'middle', z: 13 }) : '') + '</g>'; }
    return top + K.svg(g.W, g.H, o + `<g>${run[1]}</g>`, d.title || 'Search');
  }
});
}
