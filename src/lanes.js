{
const K = InlayKit, HUES = ['green', 'orange', 'purple', 'gray', 'red'];
const parse = (s) => { const m = String(s).match(/^\s*(\+?)\s*([^:]+?)\s*:\s*([^|]+?)\s*(?:\|\s*([\s\S]*))?$/); return m && { with: m[1], lane: m[2], label: m[3], text: m[4] || '' }; };
K.def('lanes', class extends K.Base {
  static need = ['lanes', 'steps'];
  static check(d) {
    if (!Array.isArray(d.lanes) || d.lanes.length < 2 || d.lanes.length > 5) return '"lanes" must be a list of two to five names.';
    for (const [i, s] of d.steps.entries()) {
      const m = parse(s);
      if (!m) return `Cannot read ${JSON.stringify(s)}. Write "Lane: what they do | explanation"`;
      if (!d.lanes.includes(m.lane)) return `"${m.lane}" is not in "lanes".`;
      if (m.with && !i) return 'The first step cannot start with "+".';
    }
    const twice = this.rows(d).find((r) => new Set(r.map((m) => m.lane)).size < r.length);
    if (twice) return `"${twice[0].lane}" cannot do two steps at the same time.`;
  }
  static rows(d) { const R = []; for (const s of d.steps) { const m = parse(s); if (m.with) R.at(-1).push(m); else R.push([m]); } return R; }
  static hint = 'Step through, or click a name to see only what they do.';
  init(d) { this.R = this.constructor.rows(d); }
  count() { return this.R?.length || 0; }
  texts() { return this.R.map((r) => r.map((m) => `**${m.label}.** ${m.text}`).join(' ')); }
  act(n, v) { if (n === 'lane') this.st.lane = this.st.lane === +v ? null : +v; else this.step = +v; }
  view(d, w) {
    const R = this.R, A = d.lanes, n = A.length, W = Math.min(w, n * 220), cw = (W + 8) / n, bw = Math.min(cw - 24, 176), z = bw < 100 ? 13 : 14, X = (l) => A.indexOf(l) * cw + (cw - 8) / 2, pick = this.st.lane;
    const heads = A.map((a) => this.wrap(a, cw - 20, z, 800)), hh = Math.max(...heads.map((h) => h.length)) * 17 + 14;
    let y = hh + 16;
    const L = R.map((r) => r.map((m) => this.wrap(m.label, bw - 14, z, 700)));
    const P = R.map((r, i) => { const h = Math.max(...L[i].map((l) => l.length)) * 17 + 20, c = y + h / 2; y += h + (r.length > 1 && i < R.length - 1 ? 50 : 36); return r.map((m) => ({ x: X(m.lane), y: c, w: bw, h })); });
    const H = y - 36 + 14, box = (p) => K.boxPts(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 9);
    // from one step to the next: straight down in the same lane, else out of the side and down, or under the row when others are beside it
    const link = (a, b, wide) => {
      const f = Math.sign(b.x - a.x), top = b.y - b.h / 2, low = a.y + a.h / 2, dx = Math.abs(b.x - a.x), r = 10, tip = [b.x, top, Math.PI / 2];
      if (!f) return { d: `M${K.r(a.x)},${K.r(low)}V${K.r(top)}`, len: top - low, tip };
      const turn = `q${f * r},0 ${f * r},${r}V${K.r(top)}`;
      if (!wide) return { d: `M${K.r(a.x + (f * a.w) / 2)},${K.r(a.y)}H${K.r(b.x - f * r)}${turn}`, len: dx - a.w / 2 - 2 * r + 1.62 * r + top - a.y, tip };
      return { d: `M${K.r(a.x)},${K.r(low)}v4q0,${r} ${f * r},${r}H${K.r(b.x - f * r)}${turn}`, len: 4 + dx - 2 * r + 3.24 * r + top - low - 14 - r, tip };
    };
    const links = (i) => (i ? P[i].flatMap((b, k) => P[i - 1].map((a) => ({ ...link(a, b, P[i - 1].length > 1), k, b }))) : []);
    const t = this.a('l' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true), i = this.step;
    const run = i ? links(i).map((e) => K.trace([{ ...e, id: e.k, to: box(e.b), in: [e.b.x, e.b.y - e.b.h / 2] }], t)) : P[0].map((p, k) => ['', K.ring(box(p), [0, 0]), { [k]: 1 }]);
    let s = A.map((a, k) => { const x = k * cw, on = pick === k; return K.rect(x, 0, cw - 8, H, 'var(--panel)', { r: 9 }) + `<g key="h${k}" ${K.btn('lane', k, `Only ${a}`, { on })}>` + K.rect(x, 0, cw - 8, hh, on ? K.col(HUES[k]) : K.tint(HUES[k], 45), { r: 9 }) + K.T(x + (cw - 8) / 2, hh / 2, heads[k], { a: 'middle', w: 800, z, lh: 17, c: on ? 'bg' : 'ink' }) + '</g>'; }).join('');
    for (let j = R.length - 1; j > 0; j--) for (const e of links(j)) s += K.wire(e, j < i ? 'lit' : j === i ? 'ink' : 'rest', j < i ? 4 : 2.4);
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    R.forEach((r, j) => r.forEach((m, k) => {
      const p = P[j][k], h = A.indexOf(m.lane), lit = j === i ? Math.max(0, ...run.map((q) => q[2][k] || 0)) : 0, mine = pick == null || pick === h;
      s += `<g key="${j}.${k}" ${K.btn('go', j, `${m.lane}: ${m.label}`, { on: j === i })}>` + K.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, K.act(lit, mine ? K.tint(HUES[h], pick === h ? 60 : 32) : 'var(--box)'), { r: 9 }) + K.T(p.x, p.y, L[j][k], { a: 'middle', z, w: j === i ? 800 : 700, lh: 17, c: mine || j === i ? 'ink' : 'dim' }) + '</g>';
    }));
    const passes = R.slice(1).reduce((q, r, j) => q + r.filter((m) => !R[j].some((o) => o.lane === m.lane)).length, 0), own = pick == null ? [] : R.flatMap((r, j) => (r.some((m) => m.lane === A[pick]) ? [j + 1] : []));
    return K.svg(W, H, s + `<g>${run.map((r) => r[1]).join('')}</g>`, d.title || 'Process') + `<div aria-live="polite" style="margin-top:10px">${pick == null ? `${R.length} steps. The work changes hands **${passes}** time${passes === 1 ? '' : 's'}.` : own.length ? `**${A[pick]}** acts in step${own.length > 1 ? 's' : ''} ${own.join(', ').replace(/, (\d+)$/, ' and $1')} of ${R.length}.` : `**${A[pick]}** has no steps.`}</div>`.replace(/\*\*([^*]+)\*\*/g, (_, q) => `<b>${K.esc(q)}</b>`);
  }
});
}
