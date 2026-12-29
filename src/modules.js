{
const K = InlayKit;
const HUES = ['orange', 'purple', 'green', 'red'];
const LINE = 18, HEAD = 32, AREA = 32, GAP = 32, SIDE = 8, IN = 6, PAD = 9, MANY = 8, WIDE = 380, SLIM = 184;
// Commas inside brackets or quotes do not separate
const split = (s, types) => {
  const out = [];
  let n = 0, q = '', l = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') { l += c + (s[++i] ?? ''); continue; } if (c === q) q = ''; } else if (/['"`]/.test(c)) q = c;
    else if (/[([{]/.test(c) || (types && c === '<')) n++;
    else if (/[)\]}]/.test(c) || (types && c === '>' && !/[=-]/.test(s[i - 1]))) n--;
    if (c === ',' && !n && !q) { out.push(l.trim()); l = ''; } else l += c;
  }
  if (l.trim()) out.push(l.trim());
  return out;
};
const KEY = /^((?:export |async |abstract |declare )*(?:function|type|interface|class|const|let|var|enum|def|func|fn) )?/;
// A function, or anything else that can be exported: a type, a class, a constant
const read = (v) => {
  const [sig, text] = [].concat(v), pre = sig.match(KEY)[0], s = sig.slice(pre.length), name = s.match(/^[^\s(<:=]+/)?.[0] || s, rest = s.slice(name.length), of = rest.match(/^<[^(]*>(?=\()/)?.[0] || '', a = name.length + of.length;
  if (s[a] !== '(') return { sig, text, pre, name, rest };
  let b = a, n = 0;
  for (; b < s.length; b++) { if (s[b] === '(') n++; if (s[b] === ')' && !--n) break; }
  return { sig, text, pre, name, of, ps: split(s.slice(a + 1, b), 1), ret: s.slice(b + 1) };
};
const word = (p) => p.replace(/^\.\.\./, '').split(/[\s:?=]/)[0];
// { mods: { id: { id, name, p, hue, syms } }, syms: { id: symbol }, uses }
const parse = (d) => {
  const mods = {}, syms = {};
  Object.entries(d.packages).forEach(([p, v], i) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error(`Package "${p}" must be {"module": ["name(param: type): result"]}.`);
    for (const [m, l] of Object.entries(v)) {
      const id = p + '/' + m, M = (mods[id] = { id, name: m, p, hue: HUES[i % 4], syms: [] });
      if (!Array.isArray(l)) throw Error(`"${id}" must be a list of what it exports. It can be empty.`);
      for (const s of l) { const f = read(s), k = id + '.' + f.name; if (syms[k]) throw Error(`"${k}" is there twice.`); M.syms.push((syms[k] = { ...f, id: k, m: id, hue: M.hue, by: [] })); }
    }
  });
  const home = (s) => Object.keys(mods).filter((m) => s === m || s.startsWith(m + '.')).sort((a, b) => b.length - a.length)[0];
  const uses = d.uses.map((c, i) => {
    const m = String(c).match(/^\s*(.+?)\s*>\s*(.+?)\s*(:(?:\s+([\s\S]*))?)?$/);
    if (!m) throw Error(`Cannot read ${JSON.stringify(c)} in "uses". Write "package/module.function > package/module.symbol: argument, argument"`);
    const [, a, b, call, args = ''] = m, h = home(a), t = home(b), f = syms[b];
    if (!h) throw Error(`"${a}" in "uses" is not in a module here. Modules: ${Object.keys(mods).join(', ')}`);
    if (!f) throw Error(t ? `"${t}" does not export "${b.slice(t.length + 1)}". It exports: ${mods[t].syms.map((x) => x.name).join(', ') || 'nothing'}` : `"${b}" in "uses" is not in a module here. Modules: ${Object.keys(mods).join(', ')}`);
    // each argument has to have a parameter: by name when it is written name=value, else by place
    const names = (f.ps || []).map(word), rest = f.ps?.at(-1)?.startsWith('...'), list = split(args);
    list.forEach((x, j) => { if (f.ps && !rest && j >= names.length && !names.includes(x.match(/^(\w+)\s*=(?![=>])/)?.[1])) throw Error(`"${c}" gives more arguments than ${f.name} takes (${names.length}).`); });
    // what uses it need not be exported, so it may be missing from the list
    if (!syms[a]) mods[h].syms.push((syms[a] = { id: a, m: h, hue: mods[h].hue, name: a === h ? 'top of the module' : a.slice(h.length + 1), rest: '', by: [], own: a === h ? 'top' : 'in' }));
    const u = { i, a: syms[a], f, call: !!call || f.ps?.length === 0, list };
    f.by.push(u);
    return u;
  });
  return { mods, syms, uses };
};
// What is open at the start: "start", else the symbol that is used most
const first = (d, T) => (d.start ? [].concat(d.start) : d.steps?.length ? [].concat(d.steps.find((s) => s.on)?.on || []).slice(0, 1) : [Object.values(T.syms).sort((a, b) => b.by.length - a.by.length)[0].id]);
// Which symbols show in full, which uses are drawn, and how many steps each module is from the first ones.
// `was` are the columns so far: a module keeps its column for as long as it is shown, so that nothing jumps across.
const grow = (T, from, open, was = {}) => {
  const show = new Set(from), depth = {}, calls = [], done = new Set();
  for (const k of from) depth[T.syms[k].m] = 0;
  for (let more = true; more; ) {
    more = false;
    for (const k of open) {
      const f = T.syms[k];
      if (done.has(k) || !(f.m in depth)) continue;
      done.add(k);
      show.add(k);
      more = true;
      for (const u of f.by) { calls.push(u); show.add(u.a.id); depth[u.a.m] ??= was[u.a.m] ?? depth[f.m] + 1; }
    }
  }
  // no empty columns
  const cols = [...new Set(Object.values(depth))].sort((a, b) => a - b);
  for (const m in depth) depth[m] = cols.indexOf(depth[m]);
  return { show, depth, calls };
};
K.def('modules', class extends K.Base {
  static need = ['packages', 'uses'];
  static hint = (d) => (d.steps?.length > 1 ? '' : 'Click a symbol to add everything that uses it. Click it again to take that away.');
  static check(d) {
    if (!Array.isArray(d.uses)) return '"uses" must be a list.';
    const T = parse(d), bad = [...[].concat(d.start || []), ...(d.steps || []).flatMap((s) => [].concat(s.on || []))].find((o) => !T.syms[o]);
    if (bad) return `"${bad}" is not a symbol here. Write "package/module.symbol".`;
    if (!Object.keys(T.syms).length) return 'There are no symbols in "packages".';
    for (const [i, s] of (d.steps || []).entries()) { const f = first(d, T), t = grow(T, f, new Set([...f, ...d.steps.slice(0, i + 1).flatMap((q) => [].concat(q.on || []))])); for (const o of [].concat(s.on || [])) if (!(T.syms[o].m in t.depth)) return `"${o}" is not drawn yet in step ${i + 1}. Open what it uses first, or add it to "start".`; }
    return null;
  }
  static css = `.sc{overflow-x:auto}.sc svg{max-width:none}`;
  init(d) {
    this.T = parse(d);
    this.first = first(d, this.T);
    this.st.open = new Set(d.start || !d.steps?.length ? this.first : []);
    this.st.all = new Set();
    this.st.last = this.first.at(-1);
    this.old = this._k = null;
    this.cols = {};
    if (d.steps?.length) this.onstep(0);
  }
  onstep(i) {
    const d = this._d, on = d.steps.slice(0, i + 1).map((s) => [].concat(s.on || []));
    this.change(new Set([...(d.start ? this.first : []), ...on.flat()]), on.at(-1)?.at(-1) || null);
  }
  span() { return K.MOVE + K.HOP; }
  // Keeps where everything was, so that it can move from there
  change(open, last) {
    this.st.open = open;
    this.st.last = last;
    this.old = this.now;
    this.turn = (this.turn || 0) + 1;
  }
  act(n, a) {
    const s = this.st;
    if (n === 'more') { s.all.add(a); this.change(s.open, s.last); return; }
    const o = new Set(s.open), had = !o.delete(a);
    if (had) o.add(a);
    this.change(o, had ? a : null);
    this.look = had && a;
    this.emit({ open: [...o] });
  }
  // Code as lines of [text, look]: on one line if it fits, else one parameter to a line
  lines(open, items, close, max, ind = '') {
    const one = [[ind], ...open, ...items.flatMap((x, i) => [[(i ? ', ' : '') + x]]), ...close];
    if (this.mw(one.map((x) => x[0]).join(''), 13, 700) <= max) return [one];
    return (items.length ? [[[ind], ...open], ...items.map((x, i) => [[ind + '  '], [x + (i < items.length - 1 ? ',' : '')]]), [[ind], ...close]] : [one]).flatMap((l) => this.cut(l, max, ind + '    '));
  }
  // A symbol as code: its signature, and inside it the calls that are drawn. `at` gives the line each call starts on.
  code(f, calls, max) {
    const top = f.own === 'top', py = /def /.test(f.pre || ''), body = calls.length && !top, brace = body && (f.ps || f.own || /class|interface/.test(f.pre)), end = brace ? (py ? ':' : ' {') : '';
    const L = top ? [] : f.own ? this.lines([[f.name, 'b'], [(brace ? '(…)' : '') + end]], [], [], max) : this.lines([...(f.pre ? [[f.pre, 'dim']] : []), [f.name, 'b'], [f.ps ? f.of + '(' : f.rest + end]], f.ps || [], f.ps ? [[')' + f.ret + end]] : [], max), at = [];
    for (const u of calls) { at.push(L.length); L.push(...this.lines([[u.f.name, 'b'], ...(u.call ? [['(']] : [])], u.call ? u.list : [], u.call ? [[')']] : [], max, top ? '' : '  ')); }
    if (brace && !py) L.push([['}']]);
    return { lines: L, at };
  }
  // A line that is still too long goes on below, further in
  cut(l, max, ind) {
    const out = [[]], m = this.mw('m', 13, 700), far = ind.length * m;
    let n = 0;
    for (const [t, c] of l) for (let p of t.match(/\s+|\S+/g) || []) {
      if (out.at(-1).some((q) => q[0].trim()) && n + p.length * m > max && p.trim()) { out.push([[ind]]); n = far; }
      while (n + p.length * m > max && p.trim()) { const k = Math.max(1, Math.floor((max - n) / m)); if (p.length <= k) break; out.at(-1).push([p.slice(0, k), c]); p = p.slice(k); out.push([[ind]]); n = far; }
      out.at(-1).push([p, c]);
      n += p.length * m;
    }
    return out;
  }
  // One module: the symbols in play in full, the others as names
  box(M, t, w) {
    const rows = [], sw = w - IN * 2;
    let y = HEAD;
    for (const f of M.syms) if (t.show.has(f.id)) {
      const calls = t.calls.filter((u) => u.a === f), q = this.code(f, calls, sw - PAD * 2), r = { f, y, lines: q.lines, at: new Map(calls.map((u, i) => [u, q.at[i]])), h: 5 + LINE * (q.lines.length + 1) + 7 };
      rows.push(r);
      y += r.h + 6;
    }
    const rest = M.syms.filter((f) => !t.show.has(f.id)), some = this.st.all.has(M.id) || rest.length <= MANY + 1 ? rest : rest.slice(0, MANY), chips = [];
    let x = 0;
    if (rest.length) y += 2;
    for (const c of [...some.map((f) => ({ f, id: f.id, s: f.name })), ...(some.length < rest.length ? [{ id: 'more ' + M.id, s: `${rest.length - some.length} more` }] : [])]) {
      const cw = Math.min(sw, this.tw(c.s, 13, 600) + 16);
      if (x && x + cw > sw) { x = 0; y += 28; }
      chips.push({ ...c, x, y, w: cw });
      x += cw + 5;
    }
    if (rest.length) y += 30;
    return { w, h: y + 2, rows, chips, name: M.name, hue: M.hue };
  }
  place(d, w) {
    const s = this.st, key = [w, this.mw('m'), this.tw('m'), ...s.open, '|', ...s.all].join();
    if (this._k === key) return this._g;
    if (this._w && this._w !== w) this.old = null;
    this._k = key; this._w = w;
    const { mods } = this.T, t = grow(this.T, this.first, s.open, this.cols), slim = w < 520, cols = Math.max(...Object.values(t.depth)) + 1, own = SIDE * 2 + IN * 2 + PAD * 2;
    this.cols = t.depth;
    // a column is as wide as its code needs. If that is too much for the page, the widest ones give way first.
    const need = Array.from({ length: cols }, (_, c) => Math.max(SLIM, ...Object.keys(t.depth).filter((m) => t.depth[m] === c).flatMap((m) => [this.tw(mods[m].name, 14, 800) + own, this.tw(mods[m].p, 14, 800) + own, ...this.box(mods[m], t, WIDE - SIDE * 2).rows.flatMap((r) => r.lines.map((l) => this.mw(l.map((x) => x[0]).join(''), 13, 700) + own + 1))])));
    let cap = WIDE;
    while (cap > 214 && need.reduce((a, n) => a + Math.min(n, cap), 0) > w - 36 - GAP * (cols - 1)) cap--;
    const wide = need.map((n) => (slim ? Math.min(w - 36, 380) : Math.min(n, cap)));
    const B = Object.fromEntries(Object.keys(t.depth).map((m) => [m, this.box(mods[m], t, wide[t.depth[m]] - SIDE * 2)])), P = {}, R = [], areas = [], tall = [];
    // where a symbol is in its column, to put what uses it at about the same height
    const top = (f) => (P[f.m] ? P[f.m].t + (B[f.m].rows.find((r) => r.f === f)?.y || 0) : 0);
    let at = 0;
    for (let c = 0; c < cols; c++) {
      const packs = {}, want = (m) => { const l = t.calls.filter((u) => u.a.m === m && t.depth[u.f.m] < c).map((u) => top(u.f)); return l.length ? Math.min(...l) : 0; };
      for (const m of Object.keys(t.depth).filter((m) => t.depth[m] === c).sort((a, b) => want(a) - want(b))) (packs[mods[m].p] ||= []).push(m);
      let y = slim ? at : 0;
      const PW = wide[c], MW = PW - SIDE * 2, x = slim ? 0 : wide.slice(c + 1).reduce((a, n) => a + n + GAP, 0);
      for (const p in packs) {
        const y0 = y, a = { id: p, hue: mods[packs[p][0]].hue, kids: packs[p], c, t: { n: this.tw(p, 14, 800), s: 0 } };
        y += AREA;
        for (const m of packs[p]) { P[m] = { x: x + PW / 2, y: y + B[m].h / 2, w: MW, h: B[m].h, l: x + SIDE, t: y }; y += B[m].h + 10; }
        areas.push(a);
        R.push({ c: a, x: x + PW / 2, y: (y0 + y) / 2, w: PW, h: y - y0 });
        y += 18;
      }
      tall[c] = y - 18;
      at = y + 8;
    }
    const h = Math.max(...tall), W = slim ? wide[0] : wide.reduce((a, n) => a + n) + (cols - 1) * GAP;
    if (!slim) { for (const m in P) P[m].y += (h - tall[t.depth[m]]) / 2; for (const r of R) r.y += (h - tall[r.c.c]) / 2; }
    // The side depends only on the columns, so that a click elsewhere never moves a line to the other side.
    // One column: all lines to a module on one side. More columns: on from the caller to the right, and round the right side within a column.
    const sides = (a, b) => { const x = t.depth[a], y = t.depth[b]; return slim ? { fa: y % 2 ? 0 : 2, fb: y % 2 ? 0 : 2 } : { fa: x < y ? 2 : 0, fb: x > y ? 2 : 0 }; };
    const E = t.calls.map((u) => { const a = B[u.a.m], b = B[u.f.m], r = a.rows.find((q) => q.f === u.a), v = b.rows.find((z) => z.f === u.f); return { a: u.a.m, b: u.f.m, pa: r.y + 5 + LINE * (r.at.get(u) + 1.5) - a.h / 2, pb: v.y + 5 + LINE * 1.5 - b.h / 2, key: u.f.id, u, ...sides(u.a.m, u.f.m) }; });
    const g = K.regions(this, areas, E, Math.max(w, W + 36), B, { w: W, h, P, R });
    for (const m in g.P) { const p = g.P[m]; Object.assign(p, B[m], { l: p.x - p.w / 2, t: p.y - p.h / 2 }); }
    g.A = areas.map((a, i) => ({ ...a, x: R[i].x - R[i].w / 2 + g.P[a.kids[0]].x - P[a.kids[0]].x, y: R[i].y - R[i].h / 2 + g.P[a.kids[0]].y - P[a.kids[0]].y, w: R[i].w, h: R[i].h }));
    // from the edge of one symbol to the edge of the other, not of their modules
    for (const e of g.E) {
      const [p, q] = [e.pts[0], e.pts.at(-1)], s0 = p[0] > g.P[e.a].x ? -1 : 1, s1 = q[0] > g.P[e.b].x ? -1 : 1, a = [p[0] + s0 * IN, p[1]], b = [q[0] + s1 * IN, q[1]];
      e.pts = [a, ...e.pts, b];
      e.d = `M${a.map(K.r)}L${e.d.slice(1)}L${b.map(K.r)}`;
      Object.assign(e, this.line(e.pts), { tip: [...b, e.tip[2]] });
    }
    return (this._g = g);
  }
  line(pts) { const at = K.along(pts); return { at, len: at.len }; }
  // Part of the way from the old places to the new ones. What is new moves along with the symbol that brought it.
  between(g, o, k) {
    const mix = (a, b) => a + (b - a) * k, was = (m) => o.P[m], f = this.T.syms[this.st.last], n = f && was(f.m) && g.P[f.m], far = n ? [was(f.m).l - n.l, was(f.m).t - n.t] : [0, 0];
    const P = Object.fromEntries(Object.entries(g.P).map(([m, p]) => { const q = was(m) || { l: p.l + far[0], t: p.t + far[1], h: p.h }; return [m, { ...p, l: mix(q.l, p.l), t: mix(q.t, p.t), h: mix(q.h, p.h), w: mix(q.w ?? p.w, p.w) }]; }));
    const A = g.A.map((a) => { const q = o.A.find((z) => z.id === a.id && z.kids.some((m) => a.kids.includes(m))) || { ...a, x: a.x + far[0], y: a.y + far[1] }; return { ...a, x: mix(q.x, a.x), y: mix(q.y, a.y), h: mix(q.h, a.h), w: mix(q.w, a.w) }; });
    // a line keeps its new shape and both its ends stay on their symbols while those move, or on the edge of a module that is still too small to show them
    const E = g.E.map((e) => {
      const off = (m, [x, y]) => { const a = P[m], b = g.P[m]; return [a.l - b.l + (x > b.l + b.w / 2 ? a.w - b.w : 0), Math.min(a.t - b.t, a.t + a.h - 10 - y)]; }, p = off(e.a, e.pts[0]), q = off(e.b, e.pts.at(-1));
      const S = Array.from({ length: 61 }, (_, i) => { const v = e.at(i / 60), s = K.clamp((i / 60 - 0.15) / 0.7, 0, 1); return [0, 1].map((j) => v[j] + p[j] + (q[j] - p[j]) * s); });
      return { ...e, ...this.line(S), pts: S, d: 'M' + S.map((v) => v.map(K.r)).join('L'), tip: [...S.at(-1), e.tip[2]] };
    });
    return { ...g, P, A, E, H: mix(o.H, g.H) };
  }
  view(d, w) {
    const st = this.st, full = this.place(d, w), k = this.old ? this.a('g' + this.turn, 1, K.MOVE, 0) : 1, g = (this.now = k < 1 ? this.between(full, this.old, k) : full);
    if (k >= 1) this.old = null;
    const last = st.open.has(st.last) ? st.last : null, mine = g.E.filter((e) => e.u.f.id === last), spot = (f) => { const p = g.P[f.m], r = p?.rows.find((q) => q.f === f); return r && [p.l + IN, p.t + r.y, p.w - IN * 2, r.h]; };
    // first everything finds its place, then the lines to the symbol light up together
    const f = this.T.syms[last], at = f && spot(f), t = !this.turn ? 1 : k < 1 ? 0 : this.a('r' + this.turn, 1, K.HOP, 0, true), run = t ? mine.map((e) => K.trace([{ d: e.d, len: e.len, tip: e.tip, to: K.boxPts(...at, 9), in: e.tip, id: 0 }], t)) : [], act = mine.length ? Math.max(0, ...run.map((r) => r[2][0] || 0)) : f ? 1 : 0;
    const code = (x, y, l) => `<text class="mono" font-size="13" font-weight="500" x="${K.r(x)}" y="${K.r(y + 4.5)}" style="fill:var(--ink)">${l.map(([q, c]) => `<tspan${c === 'b' ? ' font-weight="700"' : c === 'dim' ? ' style="fill:var(--dim)"' : ''}>${K.esc(q)}</tspan>`).join('')}</text>`;
    let s = g.A.map((a) => `<g key="a${K.esc(a.kids[0])}">` + K.rect(a.x, a.y, a.w, a.h, K.tint(a.hue, 16), { r: 9 }) + K.T(a.x + 14, a.y + 17, a.id, { w: 800 }) + '</g>').join('');
    for (const [m, p] of Object.entries(g.P)) {
      // while a module grows, what does not fit yet is cut off at its edge
      const cut = k < 1 ? `cut${Object.keys(g.P).indexOf(m)}` : '';
      s += (cut ? `<clipPath id="${cut}">${K.rect(p.l - 3, p.t, p.w + 6, p.h, 'var(--bg)', { r: 9 })}</clipPath>` : '') + `<g key="m${K.esc(m)}"${cut ? ` clip-path="url(#${cut})"` : ''}>` + K.rect(p.l, p.t, p.w, p.h, 'var(--bg)', { r: 9 }) + K.T(p.l + 12, p.t + 17, p.name, { w: 800 });
      for (const r of p.rows) {
        const x = p.l + IN, y = p.t + r.y, w = p.w - IN * 2, n = r.f.by.length, o = st.open.has(r.f.id), refs = `${n} reference${n === 1 ? '' : 's'}`, can = n || (o && !this.first.includes(r.f.id));
        s += `<g key="s${K.esc(r.f.id)}" ${can ? K.btn('n', r.f.id, `${r.f.name}, ${refs}`) + ` aria-expanded="${o}"` : ''}>` + K.rect(x, y, w, r.h, K.act(r.f.id === last ? act : 0, K.tint(r.f.hue, 26)), { r: 9 }) + K.T(x + PAD, y + 5 + LINE / 2, refs, { z: 13, w: n ? 700 : 600, c: n ? 'ink' : 'dim' }) + r.lines.map((l, i) => code(x + PAD, y + 5 + LINE * (i + 1.5), l)).join('') + '</g>';
      }
      // the rest of the module stays in the background until it is clicked
      for (const c of p.chips) s += `<g key="s${K.esc(c.id)}" ${c.f ? K.btn('n', c.id, `${c.s}, show`) : K.btn('more', c.id.slice(5), `${c.s} in ${p.name}`)}>` + K.rect(p.l + IN + c.x, p.t + c.y, c.w, 24, 'var(--box)', { r: 4 }) + K.T(p.l + IN + c.x + 8, p.t + c.y + 12, c.s, { z: 13, c: 'dim', w: c.f ? 600 : 800 }) + '</g>';
      s += '</g>';
    }
    s += '<g>' + g.E.map((e) => K.wire(e, 'rest')).join('') + `</g><g>${run.map((r) => r[0]).join('')}${f && !mine.length && at ? K.ring(K.boxPts(...at, 9), [0, 0]) : ''}${run.map((r) => r[1]).join('')}</g>`;
    const text = Object.values(this.T.syms).filter((q) => q.text);
    return `<div class="sc">${K.svg(g.W, g.H, s, d.title || 'Modules')}</div>` + (text.length ? `<ul class="dl">${text.map((q) => `<li class="${q.id === last ? 'on' : ''}"><code>${K.esc(q.name)}</code> ${K.rich(q.text)}</li>`).join('')}</ul>` : '');
  }
  // in a drawing wider than the page, what was just added comes into view
  after() {
    const b = this.$.querySelector('.sc'), g = this._g;
    if (!b || !this.look || this.old) return;
    const f = this.T.syms[this.look], l = [f.m, ...f.by.map((u) => u.a.m)].map((m) => g.P[m]?.l).filter((v) => v != null);
    this.look = null;
    b.scrollLeft = Math.min(...l) - 40;
  }
});
}
