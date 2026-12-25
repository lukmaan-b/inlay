{
const K = InlayKit;
const HUES = ['green', 'orange', 'purple', 'gray'];
const parse = (s) => { const m = String(s).match(/^\s*([^>=^:|]+?)\s*(?:([>=^])\s*([^:|]+?)\s*)?:\s*([^|]*?)\s*(?:\|\s*([\s\S]*))?$/); return m && { a: m[1], op: m[2], b: m[3], label: m[4], text: m[5] || '' }; };
// Replays the steps into commits { lane, label, from: [parents], step } and where each branch points after each step.
const play = (steps) => {
  const C = [], lanes = [], tip = {}, S = [], known = (n) => { if (!(n in tip)) throw new Error(`"${n}" has no commits yet.`); return tip[n]; };
  const add = (b, label, from, step, old) => { if (!lanes.includes(b)) lanes.push(b); C.push({ lane: b, label, from, step, old }); return (tip[b] = C.length - 1); };
  const under = (n) => { const s = new Set(), go = (c) => { if (c != null && !s.has(c)) { s.add(c); C[c].from.forEach(go); } }; go(n); return s; };
  steps.forEach((raw, i) => {
    const q = parse(raw), at = C.length;
    if (!q) throw new Error(`Cannot read ${JSON.stringify(raw)}. Write "branch: message | explanation"`);
    let left = [];
    if (!q.op) { if (!(q.a in tip) && C.length) throw new Error(`"${q.a}" is new. Write "main>${q.a}: message" to start it from another branch.`); add(q.a, q.label, q.a in tip ? [tip[q.a]] : [], i); }
    else if (q.op === '>') add(q.b, q.label, q.b in tip ? [tip[q.b], known(q.a)] : [known(q.a)], i);
    else if (q.op === '=') { known(q.a); tip[q.a] = known(q.b); }
    else {
      const have = under(known(q.b));
      for (let c = known(q.a); c != null && !have.has(c); c = C[c].from[0]) left.unshift(c);
      let p = tip[q.b];
      for (const c of left) p = add(q.a, `${C[c].label} (copy)`, [p], i, c);
      tip[q.a] = p;
    }
    S.push({ ...q, new: C.slice(at).map((_, j) => at + j), left, tip: { ...tip } });
  });
  return { C, lanes, S };
};
K.def('branches', class extends K.Base {
  static need = ['steps'];
  static check(d) { play(d.steps); }
  init(d) { this.G = play(d.steps); }
  texts() { return this.G.S.map((s) => s.text); }
  span(i) { return K.HOP * Math.max(1, this.G.S[i].new.length); }
  act(n, i) { this.step = +i; }
  view(d, w) {
    const { C, lanes, S } = this.G, now = S[this.step], slim = w < 480, LW = slim ? 26 : 34, RH = 46, R = 10, X = (l) => 14 + lanes.indexOf(l) * LW, Y = (i) => 22 + i * RH, tx = 14 + (lanes.length - 1) * LW + 28, hue = (l) => HUES[lanes.indexOf(l) % 4];
    const gone = new Set(S.slice(0, this.step + 1).flatMap((s) => s.left)), there = (c) => C[c].step <= this.step;
    // stays in the parent's lane until the last row, where no commit can be in the way
    const link = (p, c) => { const x = X(C[p].lane), z = X(C[c].lane), y = Y(p) + R, e = Y(c) - R; if (x === z) return { d: `M${x},${y}V${e}`, len: e - y }; const t = Y(c - 1) + R, n = 20; let len = t - y, [a, b] = [x, t]; for (let i = 1; i <= n; i++) { const k = i / n, u = 1 - k, m = (t + e) / 2, q = x * (u ** 3 + 3 * u * u * k) + z * (3 * u * k * k + k ** 3), r = t * u ** 3 + m * (3 * u * u * k + 3 * u * k * k) + e * k ** 3; len += Math.hypot(q - a, r - b); [a, b] = [q, r]; } return { d: `M${x},${y}V${t}C${x},${(t + e) / 2} ${z},${(t + e) / 2} ${z},${e}`, len }; };
    const M = now.new.length, t = this.a('b' + this.visit, M || 1, K.HOP * (M || 1), this.visit ? 0 : M || 1, true);
    const hop = (p, c) => ({ ...link(p, c), id: c, to: K.ovalPts(X(C[c].lane), Y(c), R), in: [X(C[c].lane), Y(c) - R] });
    // a merge runs in from both parents at once
    const runs = !M || !C[now.new[0]].from.length ? [['', K.ring(K.ovalPts(X(C[M ? now.new[0] : now.tip[now.a]].lane), Y(M ? now.new[0] : now.tip[now.a]), R), [0, 0]), { [M ? now.new[0] : now.tip[now.a]]: 1 }]] : M > 1 ? [K.trace(now.new.map((c) => hop(C[c].from[0], c)), t)] : C[now.new[0]].from.map((p) => K.trace([hop(p, now.new[0])], t));
    // what is still to come is a pale version of its branch's colour
    const tone = (l, on) => (on ? K.col(hue(l)) : K.tint(hue(l), 26));
    let s = '';
    [...C.keys()].sort((a, b) => there(a) - there(b)).forEach((c) => C[c].from.forEach((p, k) => { const e = link(p, c), old = gone.has(c); s += `<path d="${e.d}" fill="none" style="stroke:${old ? 'var(--line)' : tone(k ? C[p].lane : C[c].lane, there(c))}" stroke-width="4"/>`; }));
    s += `<g>${runs.map((r) => r[0]).join('')}</g>`;
    C.forEach((c, i) => {
      const x = X(c.lane), y = Y(i), on = there(i), old = gone.has(i), lit = Math.max(...runs.map((r) => r[2][i] || 0)), tips = lanes.filter((l) => now.tip[l] === i), cw = tips.map((l) => this.tw(l, 13, 700) + 18);
      const most = w - tx - cw.reduce((a, b) => a + b + 6, 0) - 8, L = this.wrap(c.label, Math.max(90, most), 14, 700), mine = now.new.includes(i);
      s += `<g key="${i}" ${K.btn('g', c.step, c.label, { on: mine })}>` + K.rect(0, y - RH / 2, w, RH, 'transparent') + (old ? `<circle cx="${x}" cy="${y}" r="${R - 1.2}" style="fill:var(--bg);stroke:var(--rest)" stroke-width="2.4" stroke-dasharray="4 3"/>` : `<circle cx="${x}" cy="${y}" r="${R}" style="fill:${K.act(lit, tone(c.lane, on))}"/>`) + K.T(tx, y, L, { w: mine ? 800 : 600, c: on && !old ? 'ink' : 'dim', lh: 17 });
      let cx = tx + Math.max(...L.map((l) => this.tw(l, 14, mine ? 800 : 600))) + 12;
      tips.forEach((l, j) => { s += K.rect(cx, y - 12, cw[j], 24, K.tint(hue(l), 40), { r: 9 }) + K.T(cx + 9, y, l, { z: 13, w: 700 }); cx += cw[j] + 6; });
      s += '</g>';
    });
    return K.svg(w, Y(C.length - 1) + 24, s + `<g>${runs.map((r) => r[1]).join('')}</g>`, d.title || 'Branches');
  }
});
}
