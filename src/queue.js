{
const K = InlayKit;
K.def('queue', class extends K.Base {
  static need = ['arrive', 'workers', 'each'];
  static check(d) { for (const k of ['arrive', 'workers', 'each']) if (!(d[k] > 0)) return `"${k}" must be a number above 0.`; if (d.workers > 12) return 'At most 12 workers.'; }
  static hint = 'Press Start, then change the sliders while it runs.';
  // Runs `tick(dt)` every frame while this.running and on screen.
  run(on) {
    this.running = on;
    let last;
    const f = (t) => {
      if (!this.running || !this.isConnected) return;
      if (this.vis !== false) { this.tick(Math.min(0.05, (t - (last ?? t)) / 1000)); this._draw(); }
      last = t;
      K.later(f);
    };
    if (on) K.later(f);
    this.redraw();
  }
  init(d) {
    this.running = false;
    this.st = { a: d.arrive, w: d.workers, e: d.each, t: 0, next: 0.4, q: [], busy: Array(12).fill(null), done: 0, lost: 0, wait: 0, hist: [0], hx: 0, fly: [], id: 0 };
    this.R = K.rng(d.seed || 5);
    this.lim = { a: d.maxArrive || Math.max(4, Math.ceil(d.arrive * 2.5)), w: d.maxWorkers || Math.min(12, Math.max(4, d.workers * 2)), e: d.maxEach || Math.max(1, +(d.each * 2.5).toPrecision(2)) };
  }
  set(n, v) { this.st[n] = v; }
  act(n) { if (n === 'go') this.run(!this.running); else this.init(this._d); }
  tick(dt) {
    dt *= this._d.speed || 1;
    const s = this.st, cap = this._d.limit ?? Infinity;
    s.t += dt;
    s.next -= dt;
    while (s.next <= 0) { if (s.q.length >= cap) { s.lost++; s.flash = s.t; } else s.q.push({ id: s.id++, t: s.t }); s.next += -Math.log(1 - this.R()) / s.a; }
    for (let i = 0; i < 12; i++) {
      const b = s.busy[i];
      if (b && (b.p += dt / b.len) >= 1) { s.done++; s.busy[i] = null; }
      if (!s.busy[i] && i < s.w && s.q.length) { const j = s.q.shift(); s.wait += s.t - j.t; s.busy[i] = { id: j.id, p: 0, len: Math.max(0.03, s.e * (this._d.steady ? 1 : 0.5 + this.R())) }; }
    }
    s.hx += dt;
    while (s.hx > 0.25) { s.hx -= 0.25; s.hist.push(s.q.length); if (s.hist.length > 160) s.hist.shift(); }
  }
  view(d, w) {
    const s = this.st, job = d.job || 'job', wk = d.worker || 'worker', slim = w < 520, load = (s.a * s.e) / s.w, bw = slim ? 92 : 150, bh = Math.min(30, 200 / s.w), WH = 214, x1 = w - bw, qw = x1 - (slim ? 34 : 60), r = 6.5, cell = 17, per = Math.max(3, Math.floor((qw - 4) / cell)), rows = 8, fit = per * rows, cy = 26 + WH / 2, pl = (n, q) => `${q}${n === 1 ? '' : 's'}`;
    let o = K.T(0, 9, `Waiting: ${s.q.length}${d.limit ? ` of ${d.limit}` : ''}`, { w: 700 }) + K.T(x1, 9, `${s.w} ${pl(s.w, wk)}`, { w: 700 });
    const shown = s.q.slice(0, s.q.length > fit ? fit - 1 : fit), full = d.limit && s.q.length >= d.limit;
    o += K.rect(0, 26, qw, WH, full ? K.tint('red', 18) : 'var(--panel)', { r: 9 });
    shown.forEach((j, i) => { const col = Math.floor(i / rows), row = i % rows; const x = this.a('x' + j.id, qw - 12 - col * cell, K.MOVE, 0), y = this.a('y' + j.id, 26 + 16 + row * ((WH - 32) / (rows - 1)), K.MOVE); o += `<circle cx="${K.r(x)}" cy="${K.r(y)}" r="${r}" style="fill:var(--gray)"/>`; });
    if (s.q.length > fit) o += K.T(qw, 9, `+${s.q.length - shown.length} not shown`, { z: 13, a: 'end', c: 'dim' });
    o += K.wire({ d: `M${K.r(qw + 5)},${cy}H${K.r(x1)}`, len: x1 - qw - 5, tip: [x1, cy, 0] }, 'rest');
    const gap = (WH - bh * s.w) / Math.max(1, s.w);
    for (let i = 0; i < s.w; i++) { const y = 26 + gap / 2 + i * (bh + gap), b = s.busy[i]; o += K.rect(x1, y, bw, bh, 'var(--box)', { r: 4 }) + (b ? K.rect(x1, y, bw * Math.min(1, b.p), bh, 'color-mix(in srgb,var(--lit) 45%,var(--bg))', { r: 4 }) : '') + (bh > 15 ? K.T(x1 + bw / 2, y + bh / 2, b ? 'working' : 'idle', { a: 'middle', z: 13, c: b ? 'ink' : 'dim' }) : ''); }
    for (const k in this._a) if (/^[xy]\d/.test(k) && +k.slice(1) < (s.q[0]?.id ?? s.id)) delete this._a[k];
    // backlog over time
    const H0 = 26 + WH + 26, hh = 54, top = Math.max(10, ...s.hist), st = w / 160;
    o += K.T(0, H0 - 2, `Waiting over the last 40 s (top of the chart is ${top})`, { z: 13, c: 'dim' }) + K.line(0, H0 + 12 + hh, w, H0 + 12 + hh, 'gray') + `<path d="M0,${H0 + 12 + hh}${s.hist.map((v, i) => `L${K.r(i * st)},${K.r(H0 + 12 + hh - (v / top) * hh)}`).join('')}V${H0 + 12 + hh}Z" style="fill:var(--box);stroke:var(--gray)" stroke-width="3"/>`;
    const started = s.done + s.busy.filter(Boolean).length, stat = (a, b) => `<div><div style="font-size:14px;color:var(--dim)">${a}</div><div class="big">${b}</div></div>`;
    return K.svg(w, H0 + hh + 14, o, d.title || 'Queue') + `<div class="row" style="gap:10px 34px;margin-top:12px">${stat('Finished', s.done)}${d.limit ? stat('Turned away', s.lost) : ''}${stat('Average wait', `${(started ? s.wait / started : 0).toFixed(1)} s`)}${stat(`Load on the ${K.esc(wk)}s`, `${Math.round(load * 100)}%`)}</div><div style="margin-top:8px;min-height:2.9em">${load > 1 ? `${K.esc(job[0].toUpperCase() + job.slice(1))}s arrive faster than they can be finished, so the line keeps growing${d.limit ? ' until it is full' : ''}.` : load > 0.85 ? 'There is just enough capacity on average. Bursts still build a line that is slow to clear.' : 'There is spare capacity, so a line that forms clears again.'}</div><div class="row" style="margin-top:6px"><button class="p" data-act="go">${this.running ? 'Pause' : 'Start'}</button><button data-act="reset">Reset</button></div><div class="sls">${K.slider('a', { label: `New ${K.esc(job)}s each second`, min: 0.5, max: this.lim.a, step: 0.5, v: s.a, text: K.num(s.a) })}${K.slider('w', { label: `${wk[0].toUpperCase() + wk.slice(1)}s`, min: 1, max: this.lim.w, step: 1, v: s.w, text: String(s.w) })}${K.slider('e', { label: `Time for one ${job}`, min: 0.1, max: this.lim.e, step: 0.1, v: s.e, text: K.fmt(s.e, 's') })}</div>`;
  }
});
}
