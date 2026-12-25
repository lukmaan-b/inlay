{
const K = InlayKit;
const ref = (v) => (typeof v === 'string' && v[0] === '@' ? v.slice(1) : null);
const show = (v) => (typeof v === 'string' ? `"${v}"` : JSON.stringify(v));
const states = (d) => { let V = {}, O = {}; return d.steps.map((s) => { V = { ...V, ...s.vars }; O = { ...O, ...s.objects }; for (const o of [V, O]) for (const k in o) if (o[k] === '-') delete o[k]; return { V, O }; }); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
K.def('refs', class extends K.Base {
  static need = ['steps'];
  static check(d) {
    for (const [i, { V, O }] of states(d).entries()) for (const v of [...Object.values(V), ...Object.values(O).flatMap(Object.values)]) if (ref(v) && !O[ref(v)]) return `Step ${i + 1} refers to "${v}", but there is no object "${ref(v)}" at that point.`;
    if (d.code) return K.spanErr(d);
  }
  static css = K.PRECSS + '.c{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}pre{align-self:start}';
  init(d) { this.S = states(d); }
  span() { return K.HOP; }
  view(d, w) {
    const S = this.S, { V, O } = S[this.step], was = S[this.step - 1] || { V: {}, O: {} };
    const names = [...new Set(S.flatMap((s) => Object.keys(s.V)))], objs = [...new Set(S.flatMap((s) => Object.keys(s.O)))];
    // how many arrows away from a variable each object is, at most, in any step
    const col = Object.fromEntries(objs.map((o) => [o, 1]));
    const live = (s) => { const far = {}; let at = Object.values(s.V).map(ref).filter(Boolean), n = 1; while (at.length) { const next = []; for (const o of at) if (!far[o]) { far[o] = n; next.push(...Object.values(s.O[o]).map(ref).filter(Boolean)); } at = next; n++; } return far; };
    for (const s of S) for (const [o, n] of Object.entries(live(s))) col[o] = Math.max(col[o], n);
    const txt = (k, v) => (ref(v) ? k : `${k}: ${show(v)}`), vt = (k, v) => (ref(v) ? k : `${k} = ${show(v)}`);
    const size = (o) => { const all = S.map((s) => s.O[o]).filter(Boolean); return { w: Math.min(210, Math.max(76, ...all.flatMap((v) => Object.entries(v).map(([k, x]) => this.mw(txt(k, x), 13, 700)))) + 26), h: K.cardH(Math.max(...all.map((v) => Object.keys(v).length))) }; };
    const vw = Math.min(170, Math.max(56, ...S.flatMap((s) => Object.entries(s.V).map(([k, v]) => this.mw(vt(k, v), 14, 700)))) + 26), vh = 34;
    const lay = (one) => {
      const P = {}, gap = one ? 48 : 62, top = 26;
      let x = vw + 2 + gap, H = top + names.length * (vh + 10);
      for (let c = 1; c <= (one ? 1 : Math.max(1, ...Object.values(col))); c++) {
        const l = objs.filter((o) => one || col[o] === c), z = l.map(size), W = Math.max(0, ...z.map((q) => q.w));
        let y = top;
        l.forEach((o, i) => { P[o] = { x: x + W / 2, y: y + z[i].h / 2, w: W, h: z[i].h, c }; y += z[i].h + 18; });
        H = Math.max(H, y - 8);
        x += W + gap;
      }
      return { P, W: x - gap + (one ? 46 : 30), H };
    };
    let g = lay(false);
    if (g.W > w) g = lay(true);
    const P = g.P, vy = (n) => 26 + names.indexOf(n) * (vh + 10) + vh / 2;
    // every reference as an arrow. `new` if this step made it
    const L = [];
    for (const [k, v] of Object.entries(V)) if (ref(v)) L.push({ x: vw + 2, y: vy(k), c: 0, to: ref(v), new: !same(v, was.V[k]) });
    for (const [o, v] of Object.entries(O)) Object.entries(v).forEach(([k, x], i) => { if (ref(x)) L.push({ from: P[o], y: K.cardY(P[o], i), c: P[o].c, to: ref(x), new: !same(x, was.O[o]?.[k]) }); });
    let bulge = 0;
    for (const a of L) {
      const t = P[a.to], ty = t.y - t.h / 2 + 16, box = K.boxPts(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 9), l = t.x - t.w / 2, r = t.x + t.w / 2, all = Object.values(P);
      if (t.c > a.c) {
        const x = a.x ?? a.from.x + a.from.w / 2, via = [];
        for (let c = a.c + 1; c < t.c; c++) {
          const q = all.filter((p) => p.c === c), want = a.y + ((ty - a.y) * (c - a.c)) / (t.c - a.c), clear = (y) => q.every((p) => y < p.y - p.h / 2 - 6 || y > p.y + p.h / 2 + 6);
          const y = [want, ...q.flatMap((p) => [p.y - p.h / 2 - 9, p.y + p.h / 2 + 9])].filter(clear).sort((m, n) => Math.abs(m - want) - Math.abs(n - want))[0];
          via.push([q[0].x - q[0].w / 2 - 4, y], [q[0].x + q[0].w / 2 + 4, y]);
        }
        Object.assign(a, K.curve([[x, a.y], ...via, [l, ty]]), { tip: [l, ty, 0] });
      } else if (t.c < a.c) Object.assign(a, K.curve([[a.from.x - a.from.w / 2, a.y], [r, ty + 10]]), { tip: [r, ty + 10, Math.PI] });
      else {
        const x = a.from.x + a.from.w / 2, far = x + 20 + 9 * (bulge++ % 3), up = Math.sign(ty - a.y) || -1, k = Math.min(8, Math.abs(ty - a.y) / 2);
        Object.assign(a, { d: `M${K.r(x)},${K.r(a.y)}H${K.r(far - k)}q${k},0 ${k},${up * k}V${K.r(ty - up * k)}q0,${up * k} ${-k},${up * k}H${K.r(r)}`, len: 2 * (far - x) + Math.abs(ty - a.y) - 1.7 * k, tip: [r, ty, Math.PI] });
      }
      a.hop = { d: a.d, len: a.len, tip: a.tip, to: box, in: [a.tip[0], a.tip[1]], id: a.to };
    }
    const fresh = L.filter((a) => a.new), t = this.a('r' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true), run = fresh.map((a) => K.trace([a.hop], t)), far = live(S[this.step]);
    let s = K.T(3, 9, 'Variables', { z: 13, c: 'dim' }) + (objs.length ? K.T(vw + 2 + (g.P[objs[0]].x - g.P[objs[0]].w / 2 - vw - 2), 9, 'Objects', { z: 13, c: 'dim' }) : '');
    for (const a of L) s += `<path d="${a.d}" fill="none" style="stroke:var(--rest)" stroke-width="2.4"/>` + K.arrow(...a.tip, 'rest');
    s += `<g>${run.map((r) => r[0]).join('')}</g>`;
    const mark = (x, y, v) => K.rect(x - 6, y - 10, this.mw(v, 13, 700) + 12, 20, K.tint('orange', 45));
    for (const n of names) if (n in V) {
      const y = vy(n), v = this.fit(vt(n, V[n]), vw - 24, 14, 700), ch = !ref(V[n]) && !same(V[n], was.V[n]);
      s += `<g key="v${K.esc(n)}">` + K.rect(2, y - vh / 2, vw, vh, 'var(--box)', { r: 9 }) + (ch ? K.rect(8, y - 11, vw - 12, 22, K.tint('orange', 45)) : '') + K.T(14, y, v, { mono: 1, w: 700 }) + '</g>';
    }
    for (const o of objs) if (O[o]) {
      const p = P[o], v = O[o], old = was.O[o], act = Math.max(0, ...run.map((r) => r[2][o] || 0)), lost = !far[o], l = p.x - p.w / 2, tp = p.y - p.h / 2;
      const rows = Object.entries(v).map(([k, x]) => [(a, y) => { const q = this.fit(txt(k, x), p.w - 24, 13, 700); return (!ref(x) && !same(x, old?.[k]) ? mark(a, y, q) : '') + K.T(a, y, q, { mono: 1, z: 13, c: lost ? 'dim' : 'ink' }); }, false]);
      const h = K.cardH(rows.length);
      s += `<g key="o${K.esc(o)}">` + (lost ? K.rect(l + 1.2, tp + 1.2, p.w - 2.4, h - 2.4, 'var(--bg)', { r: 8, s: 'var(--rest)', sw: 2.4, dash: K.DASH.join(' ') }) + K.T(l + 12, tp + 16, 'no references', { z: 13, c: 'dim' }) + rows.map(([f], i) => f(l + 12, tp + 38 + (i + 0.5) * 22)).join('') : K.card({ ...p, y: tp + h / 2, h }, { title: Array.isArray(v) ? 'array' : 'object', hue: Array.isArray(v) ? 'orange' : 'green', rows, act })) + '</g>';
      for (const a of L) if (a.to === o) a.hop.to = K.boxPts(l, tp, p.w, h, 9);
    }
    // the outlines are drawn after the heights are known
    const over = fresh.map((a) => K.trace([a.hop], t)[1]).join('');
    return `<div class="c">${d.code ? K.pre(d.code, d.steps[this.step].lines) : ''}<div>${K.svg(g.W, g.H, s + `<g>${over}</g>`, d.title || 'References')}</div></div>`;
  }
});
}
