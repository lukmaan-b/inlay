{
const K = InlayKit;
const KEYS = ['stack', 'promises', 'timers'];
const at = (d, n) => { const s = { stack: [], promises: [], timers: [], out: [], fresh: null }; d.steps.slice(0, n + 1).forEach((q, i) => { for (const k of KEYS) if (q[k]) s[k] = q[k]; if (q.prints != null) s.out = [...s.out, ...[].concat(q.prints)]; s.fresh = i === n && q.prints != null ? [].concat(q.prints).length : 0; }); return s; };
K.def('loop', class extends K.Base {
  static need = ['steps'];
  static check(d) {
    for (const [i, s] of d.steps.entries()) for (const k of KEYS) if (s[k] && !Array.isArray(s[k])) return `"${k}" in step ${i + 1} must be a list, such as ["main()"] or [].`;
    if (d.code) return K.spanErr(d);
  }
  static css = K.PRECSS + '.c{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}.c.v{grid-template-columns:minmax(0,1fr) 400px}pre{align-self:start}';
  span() { return K.HOP; }
  view(d, w) {
    const side = d.code && Math.max(...K.lines(d.code).map((l) => this.mw(l, 13.5, 500))) + 62 < w - 418, W = side ? 400 : Math.min(w, 520), all = d.steps.map((_, i) => at(d, i)), s = all[this.step], was = all[this.step - 1] || { stack: [], promises: [], timers: [] };
    const gap = W < 380 ? 38 : 56, sw = (W - gap) * 0.46, qw = W - gap - sw, IH = 28, most = (k) => Math.max(1, ...all.map((q) => q[k].length)), ph = (n) => 34 + n * (IH + 5) + 5;
    const hp = ph(most('promises')), ht = ph(most('timers')), hs = Math.max(ph(most('stack')), hp + ht + 14), ho = 34 + Math.max(1, ...all.map((q) => q.out.length)) * 20 + 8;
    const box = { stack: [0, 0, sw, hs], promises: [sw + gap, 0, qw, hp], timers: [sw + gap, hs - ht, qw, ht], out: [0, hs + 14, W, ho] };
    const t = this.a('l' + this.visit, 1, K.HOP, this.visit ? 0 : 1, true);
    // the newest call is at the bottom of the stack, as in in-stack; queues are taken from the top
    const slot = (k, i) => { const [x, y, bw] = box[k]; return [x + 8, y + 34 + i * (IH + 5), bw - 16, IH]; };
    const link = (k) => { const [x, y, , h] = box[k], q = [x, y + h / 2]; return { d: `M${K.r(x)},${K.r(q[1])}H${K.r(sw)}`, len: gap, tip: [sw, q[1], Math.PI], in: [sw, q[1]] }; };
    // something that left a queue and is now on the stack came along the arrow
    const moved = ['promises', 'timers'].filter((k) => was[k].some((v) => !s[k].includes(v) && s.stack.includes(v) && !was.stack.includes(v)));
    const run = moved.map((k) => K.trace([{ ...link(k), to: K.boxPts(...box.stack, 9), id: 'stack' }], t));
    const act = Math.max(0, ...run.map((r) => r[2].stack || 0));
    const panel = (k, name, sub) => { const [x, y, bw, h] = box[k]; return K.rect(x, y, bw, h, k === 'stack' ? K.act(act, 'var(--panel)') : 'var(--panel)', { r: 9 }) + K.T(x + 10, y + 17, name, { w: 800, z: bw < 150 ? 13 : 14 }) + (sub && bw > 215 ? K.T(x + bw - 10, y + 17, sub, { z: 13, a: 'end', c: 'dim' }) : ''); };
    const HUE = { stack: 'gray', promises: 'purple', timers: 'orange' };
    // an item keeps the colour of the queue it came through
    const via = {}; for (const q of all) for (const k of ['promises', 'timers']) for (const v of q[k]) via[v] = k;
    let o = panel('stack', 'Call stack') + panel('promises', 'Promises', 'taken first') + panel('timers', 'Timers', 'taken last') + panel('out', 'Console');
    for (const k of ['promises', 'timers']) { const l = link(k); o += `<path d="${l.d}" fill="none" style="stroke:var(--rest)" stroke-width="2.4"/>` + K.arrow(...l.tip, 'rest'); }
    o += `<g>${run.map((r) => r[0]).join('')}</g>`;
    for (const k of KEYS) s[k].forEach((v, i) => { const [x, y, bw, h] = slot(k, i), hue = via[v] ? HUE[via[v]] : 'gray', on = !was[k].includes(v) && this.step > 0; o += `<g key="${k}${i}">` + K.rect(x, y, bw, h, K.tint(hue, on ? 60 : 38), { r: 9 }) + K.T(x + 9, y + h / 2, this.fit(v, bw - 16, 13, on ? 700 : 600), { mono: 1, z: 13, w: on ? 700 : 600 }) + '</g>'; });
    const [ox, oy] = box.out;
    s.out.forEach((v, i) => { const y = oy + 44 + i * 20, on = i >= s.out.length - s.fresh, q = this.fit(v, W - 28, 13, 700); o += (on ? K.rect(ox + 6, y - 10, this.mw(q, 13, 700) + 12, 20, K.tint('orange', 45)) : '') + K.T(ox + 12, y, q, { mono: 1, z: 13, w: on ? 700 : 600 }); });
    return `<div class="c${side ? ' v' : ''}">${d.code ? K.pre(d.code, d.steps[this.step].lines) : ''}<div>${K.svg(W, hs + 14 + ho, o + `<g>${run.map((r) => r[1]).join('')}</g>`, d.title || 'Event loop')}</div></div>`;
  }
});
}
