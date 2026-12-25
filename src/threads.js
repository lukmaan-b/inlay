{
const K = InlayKit;
const HUES = ['orange', 'purple', 'green'];
// "x = count + 1", "lock m" or "unlock m"
const line = (s) => { let m = String(s).match(/^\s*(lock|unlock)\s+(\w+)\s*$/); if (m) return { src: s, op: m[1], to: m[2] }; m = String(s).match(/^\s*(\w+)\s*=(?!=)\s*(.+)$/); return m && { src: s, to: m[1], f: K.expr(m[2]) }; };
// Runs the lines in the given order of threads. Every entry is one row of the drawing.
const run = (T, shared, order) => {
  const mem = { ...shared }, own = T.map(() => ({})), pc = T.map(() => 0), held = {}, rows = [];
  for (const i of order) {
    const l = T[i][pc[i]];
    if (!l) continue;
    if (l.op === 'lock' && held[l.to] != null) { rows.push({ i, src: l.src, wait: held[l.to], mem: { ...mem } }); continue; }
    const r = { i, src: l.src };
    if (l.op) { if (l.op === 'lock') held[l.to] = i; else delete held[l.to]; r.lock = l.to; r.note = l.op === 'lock' ? 'got it' : 'released'; }
    else { const v = l.f({ ...mem, ...own[i] }); r.reads = l.f.vars.filter((q) => q in mem && !(q in own[i])); if (l.to in mem) { r.wrote = l.to; mem[l.to] = v; } else { own[i][l.to] = v; r.note = `${l.to} is ${K.num(v)}`; } }
    pc[i]++;
    rows.push({ ...r, mem: { ...mem } });
  }
  const next = T.map((t, i) => t[pc[i]]);
  return { rows, mem, next, stuck: next.map((l) => l?.op === 'lock' && held[l.to] != null) };
};
K.def('threads', class extends K.Base {
  static need = ['shared', 'threads'];
  static check(d) {
    const n = Object.keys(d.threads);
    if (n.length < 2 || n.length > 3) return '"threads" needs two or three threads.';
    for (const t of n) { const own = new Set(); for (const s of d.threads[t]) { const l = line(s); if (!l) return `Cannot read ${JSON.stringify(s)}. Write "x = count + 1", "lock m" or "unlock m".`; if (l.f) { for (const v of l.f.vars) if (!(v in d.shared) && !own.has(v)) return `"${v}" in "${s}" has no value yet in ${t}.`; own.add(l.to); } } }
    for (const [k, o] of Object.entries(d.orders || {})) if (!/^\d+$/.test(o) || [...o].some((c) => c < 1 || c > n.length)) return `The order "${k}" must be digits, such as "1212", where 1 is ${n[0]}.`;
    for (const k of Object.keys(d.goal || {})) if (!(k in d.shared)) return `"${k}" in "goal" is not in "shared".`;
  }
  static hint = 'Pick an order. Or press Start again, then choose which thread runs next.';
  init(d) {
    this.N = Object.keys(d.threads); this.T = Object.values(d.threads).map((t) => t.map(line));
    const all = this.T.map((t) => t.length), turns = Array.from({ length: Math.max(...all) * 3 }, () => this.T.map((_, i) => i)).flat();
    // any lines an order leaves out are run in turn at the end
    this.O = Object.entries(d.orders || { 'In turn': '1' }).map(([k, o]) => { const l = d.orders ? [...o].map((c) => c - 1) : []; for (const i of turns) { const r = run(this.T, d.shared, l); if (!r.next.some(Boolean)) break; if (r.next[i] && !r.stuck[i]) l.push(i); } return [k, l]; });
    this.st.o = [...this.O[0][1]]; this.st.pick = 0;
  }
  act(n, a) {
    if (n === 'pick') { this.st.pick = +a; this.st.o = [...this.O[a][1]]; this.visit = 0; }
    if (n === 'zero') { this.st.pick = null; this.st.o = []; this.visit = 0; }
    if (n === 'run') { this.st.pick = null; this.st.o.push(+a); this.visit++; }
  }
  view(d, w) {
    const r = run(this.T, d.shared, this.st.o), n = this.N.length, keys = Object.keys(d.shared), gap = w < 480 ? 26 : 44, W = Math.min(w, 200 * n + 130 + gap * n);
    const show = (m) => keys.map((k) => `${k} = ${K.num(m[k])}`), sw = Math.max(w < 480 ? 68 : 90, ...keys.map((k) => this.mw(`${k} = 00`, 13, 700) + 14)), tw = (W - sw - gap * n) / n;
    // the shared values sit after the first thread, so that no arrow crosses another thread's line
    const tx = (i) => (i ? tw + gap + sw + gap + (i - 1) * (tw + gap) : 0), sx = tw + gap, sh = keys.length * 20 + 10, y0 = 34 + sh + 12;
    // long lines go on more than one row of text, so that no code is cut off
    const cut = (v) => { const out = ['']; for (const p of v.trim().split(/\s+/)) { const q = out.at(-1) ? out.at(-1) + ' ' + p : p; if (out.at(-1) && this.mw(q, 13, 700) > tw - 18) out.push('  ' + p); else out[out.length - 1] = q; } return out; };
    const BH = 8 + 18 * Math.max(2, ...this.T.flat().map((l) => cut(l.src).length + (l.op || !(l.to in d.shared) ? 1 : 0))), H = Math.max(BH + 10, sh + 10);
    const total = Math.max(this.T.flat().length, ...this.O.map((o) => run(this.T, d.shared, o[1]).rows.length), r.rows.length), Y = (j) => y0 + j * H;
    const t = this.a('t' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true), last = r.rows.length - 1;
    let s = this.N.map((k, i) => K.rect(tx(i), 0, tw, 26, K.tint(HUES[i], 45), { r: 9 }) + K.T(tx(i) + tw / 2, 13, k, { a: 'middle', w: 800 })).join('') + K.T(sx + sw / 2, 13, 'Shared', { a: 'middle', w: 800 });
    const cell = (y, m, was, on) => K.rect(sx, y, sw, sh, on, { r: 9 }) + show(m).map((v, k) => (was && m[keys[k]] !== was[keys[k]] ? K.rect(sx + 4, y + 5 + k * 20, sw - 8, 20, K.tint('orange', 50)) : '') + K.T(sx + sw / 2, y + 15 + k * 20, v, { a: 'middle', mono: 1, z: 13, w: 700 })).join('');
    s += K.line(sx + sw / 2, 34 + sh, sx + sw / 2, Y(total - 1) + BH / 2, 'line', 2.4) + cell(34, d.shared, null, 'var(--box)');
    let lit = '', over = '';
    r.rows.forEach((q, j) => {
      const y = Y(j), x = tx(q.i), mid = y + BH / 2, was = j ? r.rows[j - 1].mem : d.shared, uses = q.wrote || q.reads?.length, dir = q.i ? -1 : 1, near = q.i ? x : x + tw, far = q.i ? sx + sw : sx;
      let act = 0;
      if (uses) {
        // a write goes to the shared value, a read comes from it
        const [a, b] = q.wrote ? [near, far] : [far, near], ang = (b > a ? 0 : Math.PI), e = `M${K.r(a)},${mid}H${K.r(b)}`;
        s += `<path d="${e}" fill="none" style="stroke:var(--rest)" stroke-width="2.4"/>` + K.arrow(b, mid, ang, 'rest');
        if (j === last && this.visit) { const g = K.trace([{ d: e, len: Math.abs(b - a), tip: [b, mid, ang], in: [b, mid], id: 'x', to: q.wrote ? K.boxPts(sx, mid - sh / 2, sw, sh, 9) : K.boxPts(x, y, tw, BH, 9) }], t); lit += g[0]; over += g[1]; act = g[2].x || 0; }
        s += `<g key="s${j}">` + cell(mid - sh / 2, q.mem, was, q.wrote ? K.act(act) : 'var(--box)') + '</g>';
      }
      const L = cut(q.src), note = q.wait != null ? `waits for ${this.N[q.wait]}` : q.note;
      s += `<g key="${j}">` + (q.wait != null ? K.rect(x + 1.2, y + 1.2, tw - 2.4, BH - 2.4, 'none', { r: 8, s: 'var(--rest)', sw: 2.4, dash: K.DASH.join(' ') }) : K.rect(x, y, tw, BH, q.wrote || !act ? K.tint(HUES[q.i], 20) : K.act(act), { r: 9 })) + K.T(x + 10, mid - (note ? 9 : 0), L, { mono: 1, z: 13, w: 700, lh: 18, c: q.wait != null ? 'dim' : 'ink' }) + (note ? K.T(x + 10, mid + 9 * L.length, note, { z: 13, c: 'dim' }) : '') + '</g>';
    });
    const end = !r.next.some(Boolean), goal = Object.entries(d.goal || {}), wrong = goal.filter(([k, v]) => r.mem[k] !== v);
    const chip = (ok) => `<b style="background:var(--${ok ? 'green' : 'red'});color:var(--bg);border-radius:4px;padding:2px 8px;margin-right:8px">${ok ? '✓ Right' : '✕ Wrong'}</b>`;
    const res = !goal.length ? '' : end ? chip(!wrong.length) + (wrong.length ? wrong.map(([k, v]) => `${K.esc(k)} ends at ${K.num(r.mem[k])}, but it should be ${K.num(v)}.`).join(' ') : goal.map(([k, v]) => `${K.esc(k)} ends at ${K.num(v)}, as it should.`).join(' ')) : r.stuck.every((q, i) => q || !r.next[i]) ? chip(false) + 'Each thread is waiting for the other, so neither can go on.' : 'Not finished yet.';
    return `<div style="margin-bottom:14px">${K.seg('pick', this.O.map(([k], i) => [i, k]), this.st.pick, 'Order')}</div>` + K.svg(W, Y(total - 1) + BH + 2, s + `<g>${lit}</g><g>${over}</g>`, d.title || 'Threads') + `<div aria-live="polite" style="margin-top:12px;min-height:26px">${res}</div><div class="row" style="margin-top:8px">${this.N.map((k, i) => `<button data-act="run" data-arg="${i}"${r.next[i] && !r.stuck[i] ? '' : ' disabled'}>Run ${K.esc(k)}</button>`).join('')}<button data-act="zero">Start again</button></div>`;
  }
});
}
