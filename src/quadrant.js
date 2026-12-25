{
const K = InlayKit, HUES = ['green', 'purple', 'orange', 'gray'];
K.def('quadrant', class extends K.Base {
  static need = ['x', 'y', 'corners', 'items'];
  static max = 640;
  static check(d) {
    for (const k of ['x', 'y']) if (!Array.isArray(d[k]) || d[k].length !== 2) return `"${k}" must be ["low end", "high end"].`;
    if (!Array.isArray(d.corners) || d.corners.length !== 4) return '"corners" must be four names: top left, top right, bottom left, bottom right.';
    for (const [k, p] of Object.entries(d.items)) if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => v >= 0 && v <= 100)) return `"${k}" must be [x, y], each from 0 to 100.`;
  }
  static hint = 'Drag anything to where you think it belongs.';
  constructor() {
    super();
    // up and down move an item up and down; the shared handler does left and right
    this.shadowRoot.addEventListener('keydown', (e) => {
      const k = e.target.closest?.('[data-drag]'), f = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (!k || !f) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const p = this.st.at[k.dataset.arg];
      this.put(k.dataset.arg, p[0], p[1] + f * (e.shiftKey ? 25 : 5)); this.redraw();
    }, true);
  }
  init(d) { this.st.at = Object.fromEntries(Object.entries(d.items).map(([k, p]) => [k, [...p]])); }
  put(k, x, y) { this.st.at[k] = [K.clamp(Math.round(x), 0, 100), K.clamp(Math.round(y), 0, 100)]; this.emit({ item: k, at: this.st.at[k], corner: this._d.corners[this.corner(k)] }); }
  corner(k) { const [x, y] = this.st.at[k]; return (y >= 50 ? 0 : 2) + (x >= 50 ? 1 : 0); }
  set(_, v, k) { this.put(k, v, this.st.at[k][1]); }
  move(_, x, y, k) { const { l, W, H } = this.G; this.put(k, ((x - l) / W) * 100, 100 - (y / H) * 100); }
  act() { this.init(this._d); }
  view(d, w) {
    const l = 24, W = w - l, H = Math.min(430, Math.max(300, W * 0.72)), at = this.st.at, X = (v) => l + (v / 100) * W, Y = (v) => H - (v / 100) * H, slim = w < 460, z = slim ? 13 : 14, hue = (i) => d.colors?.[d.corners[i]] || HUES[i];
    this.G = { l, W, H };
    let s = '', o = '';
    d.corners.forEach((c, i) => {
      const x = l + (i % 2) * (W / 2 + 2), y = i > 1 ? H / 2 + 2 : 0, cw = W / 2 - 2, ch = H / 2 - 2;
      s += K.rect(x, y, cw, ch, K.tint(hue(i), 24), { r: 9 }) + K.T(i % 2 ? x + cw - 12 : x + 12, i > 1 ? y + ch - 16 : 16, this.wrap(c, cw - 24, 15, 800)[0], { z: 15, w: 800, a: i % 2 ? 'end' : 'start' });
    });
    const side = (t, a, y) => `<g transform="rotate(-90 9 ${K.r(y)})">${K.T(9, y, t, { z: 13, c: 'dim', a })}</g>`;
    s += K.T(l, H + 16, d.x[0], { z: 13, c: 'dim' }) + K.T(w, H + 16, d.x[1], { z: 13, c: 'dim', a: 'end' }) + side(d.y[0], 'start', H) + side(d.y[1], 'end', 0);
    // each name goes on the side of its dot where it covers least
    const taken = [...Object.values(at).map(([x, y]) => ({ x: X(x) - 10, y: Y(y) - 10, w: 20, h: 20 })), ...d.corners.map((c, i) => { const tw = this.tw(c, 15, 800); return { x: i % 2 ? w - 12 - tw : l + 12, y: i > 1 ? H - 26 : 6, w: tw, h: 20 }; })];
    const names = Object.keys(at), own = this._drag?.arg;
    names.forEach((k, i) => {
      const [x, y] = [X(at[k][0]), Y(at[k][1])], L = this.wrap(k, slim ? 92 : 130, z, 700), tw = Math.max(...L.map((t) => this.tw(t, z, 700))), h = L.length * 16;
      let best = Infinity, b;
      for (const [cost, q, a, ty] of [[0, x + 14, 'start', y], [1, x - 14, 'end', y], [2, x, 'middle', y - 13 - h / 2], [2, x, 'middle', y + 13 + h / 2]]) {
        const r = { x: a === 'start' ? q : a === 'end' ? q - tw : q - tw / 2, y: ty - h / 2, w: tw, h }, over = taken.reduce((n, t, j) => n + (j === i ? 0 : Math.max(0, Math.min(r.x + r.w, t.x + t.w) - Math.max(r.x, t.x)) * Math.max(0, Math.min(r.y + r.h, t.y + t.h) - Math.max(r.y, t.y))), 0), c = cost + over + (r.x < l + 2 || r.x + r.w > w - 2 || r.y < 0 || r.y + r.h > H ? 5000 : 0) + ((r.x - 3 < l + W / 2) !== (r.x + r.w + 3 < l + W / 2) ? 900 : 0) + ((r.y < H / 2) !== (r.y + r.h < H / 2) ? 900 : 0);
        if (c < best) { best = c; b = { ...r, q, a, ty }; }
      }
      taken.push(b);
      const [ox, oy] = d.items[k];
      if (ox !== at[k][0] || oy !== at[k][1]) s += K.line(X(ox), Y(oy), x, y, 'rest', 2.4) + `<circle cx="${K.r(X(ox))}" cy="${K.r(Y(oy))}" r="6" style="fill:var(--rest)"/>`;
      o += `<g key="${K.esc(k)}">${K.T(b.q, b.ty, L, { a: b.a, z, w: own === k ? 800 : 700, lh: 16 })}${K.knob('i', x, y, { arg: k, v: at[k][0], min: 0, max: 100, step: 5, label: k, text: `${d.x[0]} to ${d.x[1]} ${at[k][0]}, ${d.y[0]} to ${d.y[1]} ${at[k][1]}: ${d.corners[this.corner(k)]}` })}</g>`;
    });
    const same = names.every((k) => at[k].join() === d.items[k].join());
    return K.svg(w, H + 24, s + o, d.title || 'Quadrant') + `<ul class="dl" aria-live="polite">${d.corners.map((c, i) => { const m = names.filter((k) => this.corner(k) === i); return `<li style="padding-left:0"><i class="sw" style="--c:${K.tint(hue(i), 60)}"></i><b>${K.rich(c)}:</b> ${m.map(K.esc).join(', ') || 'nothing'}</li>`; }).join('')}</ul><div style="margin-top:8px"><button data-act="reset"${same ? ' disabled' : ''}>Put them back</button></div>`;
  }
});
}
