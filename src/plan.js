{
const K = InlayKit;
const read = (d) => d.tasks.map(([name, len, after, text]) => ({ name, len, after: [].concat(after || []), text }));
K.def('plan', class extends K.Base {
  static need = ['tasks'];
  static check(d) {
    const seen = [];
    for (const t of d.tasks) {
      if (!Array.isArray(t) || typeof t[0] !== 'string' || !(t[1] > 0)) return `Cannot read ${JSON.stringify(t)}. Write ["name", length, "the task it waits for", "text"]`;
      for (const a of [].concat(t[2] || [])) if (!seen.includes(a)) return `"${t[0]}" waits for "${a}", which is not listed above it.`;
      if (seen.includes(t[0])) return `"${t[0]}" is listed twice.`;
      seen.push(t[0]);
    }
    if (d.unit && !['day', 'week'].includes(d.unit)) return '"unit" must be "day" or "week".';
    if (d.start && !(/^\d{4}-\d\d-\d\d$/.test(d.start) && +new Date(d.start))) return '"start" must be a date such as "2027-03-01".';
  }
  static hint = 'Drag the end of a task to make it take longer, and see what else moves.';
  init(d) { this.T = read(d); this.st.len = Object.fromEntries(this.T.map((t) => [t.name, t.len])); this.was = this.solve(this.st.len); this.top = Math.ceil(this.was.end * 1.35); }
  // when each task starts and ends, and how much later it could end without moving the finish
  solve(len) {
    const S = {}, E = {}, spare = {};
    for (const t of this.T) { S[t.name] = Math.max(0, ...t.after.map((a) => E[a])); E[t.name] = S[t.name] + len[t.name]; }
    const end = Math.max(...Object.values(E));
    for (const t of [...this.T].reverse()) spare[t.name] = Math.min(end, ...this.T.filter((n) => n.after.includes(t.name)).map((n) => S[n.name] + spare[n.name])) - E[t.name];
    return { S, E, spare, end };
  }
  set(_, v, k) { this.st.len[k] = v; this.emit({ lengths: { ...this.st.len }, end: this.solve(this.st.len).end }); }
  move(_, x, y, k) { const { l, u } = this.G; this.set(0, K.clamp(Math.round((x - l) / u - this.solve(this.st.len).S[k]), 1, this.most(k)), k); }
  most(k) { return this.T.find((t) => t.name === k).len + this.top - this.was.end; }
  act() { this.st.len = Object.fromEntries(this.T.map((t) => [t.name, t.len])); }
  date(v, long) { const d = this._d; return d.start ? new Date(+new Date(d.start) + v * 864e5 * (d.unit === 'week' ? 7 : 1)).toLocaleDateString('en-GB', { day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' }) : K.num(v); }
  view(d, w) {
    const T = this.T, len = this.st.len, now = this.solve(len), was = this.was, unit = d.unit || 'day', many = (n) => `${K.num(n)} ${unit}${n === 1 ? '' : 's'}`, slim = w < 520, lw = slim ? 0 : Math.min(190, Math.max(...T.flatMap((t) => [this.tw(t.name, 14, 800), this.tw(`${many(this.top)}, ${this.top} spare`, 13)])) + 14), l = lw + 6, hi = Math.max(this.top, now.end), u = (w - l - 16) / hi, RH = slim ? 58 : 46, BH = 22, X = (v) => l + v * u, Y = (i) => 6 + i * RH + (slim ? 36 : RH / 2), H = 6 + T.length * RH;
    this.G = { l, u };
    const slide = this._drag ? 0 : K.MOVE, S = {}, E = {};
    for (const t of T) { S[t.name] = this.a('s' + t.name, now.S[t.name], slide); E[t.name] = this.a('e' + t.name, now.E[t.name], slide); }
    let s = '', o = '';
    const marks = K.ticks(0, hi, slim ? 4 : 7).filter((v) => v % 1 === 0);
    for (const v of marks) { const lab = this.date(v); s += K.line(X(v), 0, X(v), H, 'line') + K.T(K.clamp(X(v), this.tw(lab, 13) / 2, w - this.tw(lab, 13) / 2), H + 13, lab, { a: 'middle', z: 13, c: 'dim' }); }
    // an arrow leaves the end of a task and comes down on the start of the one that waits for it
    const links = [[], []], down = [], nth = {};
    T.forEach((t, i) => t.after.forEach((a) => {
      const j = T.findIndex((q) => q.name === a), x0 = X(E[a]), k = (nth[a] = (nth[a] ?? -1) + 1), bw = (E[t.name] - S[t.name]) * u, x1 = X(S[t.name]) + Math.min(13 + 16 * k, Math.max(bw / 2, bw - 14)), y0 = Y(j), y1 = Y(i) - BH / 2, r = Math.min(8, x1 - x0), tight = !now.spare[a] && !now.spare[t.name] && now.S[t.name] === now.E[a];
      down.push([x1, y0, y1]);
      links[+tight].push(K.wire({ d: `M${K.r(x0)},${y0}H${K.r(x1 - r)}q${K.r(r)},0 ${K.r(r)},${K.r(r)}V${y1}`, len: x1 - x0 + y1 - y0 - 0.38 * r, tip: [x1, y1, Math.PI / 2] }, tight ? 'ink' : 'rest'));
    }));
    s += links.flat().join('');
    T.forEach((t, i) => {
      const k = t.name, y = Y(i), x0 = X(S[k]), x1 = X(E[k]), tight = !now.spare[k], moved = now.E[k] !== was.E[k], ox = X(was.E[k]), lab = many(len[k]) + (tight ? '' : `, ${K.num(now.spare[k])} spare`);
      if (slim) {
        // the first place where the name is clear of the arrows, without the time if there is no other way
        const V = down.filter((v) => v[1] < y - 16 && v[2] > y - 34).map((v) => v[0]);
        const spot = [`${k}: ${lab}`, `${k}: ${many(len[k])}`, k].flatMap((q) => { const tw = this.tw(q, 14, 700); return [0, ...V.map((v) => v + 11), ...V.map((v) => v - 11 - tw)].map((x) => [x, q, tw]); }).filter(([x, , tw]) => x >= 0 && x + tw <= w).find(([x, , tw]) => V.every((v) => v < x - 9 || v > x + tw + 9)) || [0, k];
        o += K.T(spot[0], y - 23, spot[1], { w: 700, halo: 1 });
      }
      else s += K.T(lw - 8, y - 8, this.wrap(k, lw - 8, 14, 700)[0], { a: 'end', w: 700 }) + K.T(lw - 8, y + 9, lab, { a: 'end', z: 13, c: 'dim' });
      s += K.rect(x0, y - BH / 2, Math.max(3, x1 - x0), BH, K.tint(tight ? 'blue' : 'green', tight ? 100 : 45), { r: 4 });
      if (moved) s += K.line(ox, y - BH / 2 - 4, ox, y + BH / 2 + 4, 'ink', 2.4);
      o += K.knob('t', x1, y, { arg: k, v: len[k], min: 1, max: this.most(k), step: 1, label: `Length of ${k}`, text: many(len[k]) });
    });
    const late = now.end - was.end, tight = T.filter((t) => !now.spare[t.name]).map((t) => `<b>${K.esc(t.name)}</b>`), fin = d.start ? `on <b>${this.date(now.end - (unit === 'week' ? 1 / 7 : 1), 1)}</b>` : `after <b>${many(now.end)}</b>`, same = T.every((t) => len[t.name] === t.len);
    return `<div class="lg"><span><i class="sw" style="--c:var(--blue)"></i>decides the finish</span><span><i class="sw" style="--c:${K.tint('green', 45)}"></i>has time to spare</span></div>` + K.svg(w, H + 22, s + o, d.title || 'Plan') + `<div class="row" style="margin-top:10px;align-items:flex-start;flex-wrap:nowrap"><div aria-live="polite" style="flex:1;min-height:2.9em">Finishes ${fin}${late ? `, ${many(Math.abs(late))} ${late > 0 ? 'later' : 'earlier'} than planned` : ', as planned'}. Any delay to ${tight.join(', ').replace(/, (<b>[^,]*)$/, ' or $1')} moves the finish.</div><button data-act="reset"${same ? ' disabled' : ''}>Reset</button></div>` + (T.some((t) => t.text) ? `<ul class="dl">${T.filter((t) => t.text).map((t) => `<li><b>${K.esc(t.name)}.</b> ${K.rich(t.text)}</li>`).join('')}</ul>` : '');
  }
});
}
