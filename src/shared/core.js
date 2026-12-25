// Shared by every component. Loaded once per page; later copies do nothing.
if (!globalThis.InlayKit) {
const K = (globalThis.InlayKit = { defs: {} });
const inDoc = typeof document !== 'undefined';
const NAMES = ['blue', 'orange', 'green', 'purple', 'red', 'gray'];
K.NAMES = NAMES;

// ---------- text ----------
const esc = (K.esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
// **bold**  `code`  [blue|word]  [link](https://…)
K.rich = (s) =>
  esc(s)
    .replace(/\[(blue|orange|green|purple|red|gray)\|([^\]]+)\]/g, '<span class="cw" style="--c:var(--$1)">$2</span>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
const plain = (K.plain = (s) =>
  String(s ?? '')
    .replace(/\[(?:blue|orange|green|purple|red|gray)\|([^\]]+)\]/g, '$1')
    .replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1')
    .replace(/\*\*|`/g, ''));

// ---------- numbers ----------
const clamp = (K.clamp = (v, a, b) => Math.max(a, Math.min(b, v)));
K.num = (v, big) => {
  const a = Math.abs(v);
  if (big && a >= 1e4) {
    const [n, u] = a >= 1e12 ? [1e12, 'T'] : a >= 1e9 ? [1e9, 'bn'] : a >= 1e6 ? [1e6, 'M'] : [1e3, 'k'];
    return +(v / n).toPrecision(3) + u;
  }
  const dp = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 || a === 0 ? 2 : Math.min(8, 1 - Math.floor(Math.log10(a)));
  return (+v.toFixed(dp)).toLocaleString('en', { maximumFractionDigits: dp });
};
// ---------- drawing ----------
K.col = (c, d = 'ink') => `var(--${NAMES.includes(c) || ['ink', 'dim', 'line', 'bg', 'panel', 'lit', 'tint', 'box', 'rest'].includes(c) ? c : d})`;
K.tint = (c, p) => `color-mix(in srgb,${K.col(c)} ${p}%,var(--bg))`;
// The fill of a shape that is `a` (0 to 1) of the way to active
K.act = (a, rest = 'var(--box)') => (a <= 0 ? rest : a >= 1 ? 'var(--tint)' : `color-mix(in srgb,var(--tint) ${r1(a * 100)}%,${rest})`);
const r1 = (K.r = (v) => Math.round(v * 100) / 100);
// y is the vertical middle of the block
K.T = (x, y, s, o = {}) => {
  const L = Array.isArray(s) ? s : [s], z = o.z || 14, lh = o.lh || z * 1.25;
  const y0 = y - ((L.length - 1) * lh) / 2 + z * 0.35;
  return `<text class="${o.halo ? 'halo' : ''}${o.mono ? ' mono' : ''}" text-anchor="${o.a || 'start'}" font-size="${z}" font-weight="${o.w || 600}" style="fill:${K.col(o.c)}"${o.o != null ? ` opacity="${r1(o.o)}"` : ''}>${L.map((l, i) => `<tspan x="${r1(x)}" y="${r1(y0 + i * lh)}">${esc(plain(l))}</tspan>`).join('')}</text>`;
};
// An arrowhead for the shape edge at (x, y). It stops 5 px before it, and its corners are round.
K.arrow = (x, y, ang, c = 'ink') => {
  const z = c === 'lit' ? 13 : 12, p = (d, s) => `${r1(x + Math.cos(ang) * -6.5 + Math.cos(ang + d) * s)},${r1(y + Math.sin(ang) * -6.5 + Math.sin(ang + d) * s)}`;
  return `<path d="M${p(0, 0)}L${p(2.62, z)}L${p(-2.62, z)}Z" style="fill:${K.col(c)};stroke:${K.col(c)}" stroke-width="3" stroke-linejoin="round"/>`;
};
// Where the line of an arrow ends, measured back from that edge: inside the head
K.STOP = 13;
// The dashes that show only a to b (in px) of a path, keeping a dashed line dashed
K.dash = (a, b, soft) => {
  let D = [0, a, b - a, 9999];
  const [on, off] = K.DASH;
  if (soft) { D = []; let at = 0; for (let s = Math.floor(a / (on + off)) * (on + off); s < b; s += on + off) { const p = Math.max(a, s), q = Math.min(b, s + on); if (q > p) { if (!D.length) D.push(0); D.push(p - at, q - p); at = q; } } D.push(9999); if (D.length % 2) D.push(0); }
  return D.map(r1).join(' ');
};
// An arrow: { d, len, tip: [x, y, angle], soft }. The path runs from edge to edge. Without a tip it is a plain line.
K.wire = (e, c, w = 2.4) => `<path d="${e.d}" fill="none" style="stroke:${K.col(c)}" stroke-width="${w}"${e.tip || e.soft ? ` stroke-dasharray="${K.dash(0, e.len - (e.tip ? K.STOP : 0), e.soft)}"` : ''}/>` + (e.tip ? K.arrow(...e.tip, c) : '');
K.line = (x1, y1, x2, y2, c = 'line', w = 1, dash) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" style="stroke:${K.col(c)}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
K.rect = (x, y, w, h, fill, o = {}) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${o.r ?? 4}" style="fill:${fill}${o.s ? `;stroke:${o.s}` : ''}"${o.s ? ` stroke-width="${o.sw || 1.5}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.o != null ? ` opacity="${r1(o.o)}"` : ''}${o.x || ''}/>`;
K.svg = (w, h, inner, label = 'Diagram') => `<svg viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" role="group" aria-label="${esc(plain(label))}">${inner}</svg>`;
K.btn = (act, arg, label, o = {}) => `data-act="${act}" data-arg="${esc(arg)}" tabindex="0" role="button" aria-label="${esc(plain(label))}"${o.on != null ? ` aria-pressed="${!!o.on}"` : ''}`;
K.seg = (act, opts, cur, label = '') =>
  `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button data-act="${act}" data-arg="${esc(v)}" aria-pressed="${v === cur}">${K.rich(t)}</button>`).join('')}</div>`;
// ---------- in-place DOM patch, so focus and pointer capture survive a redraw ----------
const morph = (K.morph = (a, b) => {
  const want = [...b.childNodes];
  const keyed = {};
  for (const c of a.children) { const k = c.getAttribute('key'); if (k) keyed[k] = c; }
  want.forEach((n, i) => {
    let o = a.childNodes[i];
    const k = n.nodeType === 1 && n.getAttribute('key');
    if (k && keyed[k] && keyed[k] !== o) { a.insertBefore(keyed[k], o || null); o = keyed[k]; }
    if (!o) return a.append(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && (o.getAttribute('key') || '') !== (k || ''))) return k || !o.getAttribute?.('key') ? (k && o.getAttribute?.('key') ? a.insertBefore(n, o) : o.replaceWith(n)) : a.insertBefore(n, o);
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if (o.nodeName === 'INPUT' && o.value !== n.getAttribute('value')) o.value = n.getAttribute('value');
    morph(o, n);
  });
  while (a.childNodes.length > want.length) a.lastChild.remove();
});

const CSS = `
:host{display:block;margin:2rem 0;max-width:100%}
:host([hidden]){display:none}
.in{--mix:#55688c;--dim:color-mix(in srgb,var(--ink) 72%,var(--bg));--box:color-mix(in srgb,var(--mix) 13%,var(--bg));--panel:color-mix(in srgb,var(--mix) 6.5%,var(--bg));--rest:color-mix(in srgb,var(--mix) 45%,var(--bg));--line:color-mix(in srgb,var(--mix) 21%,var(--bg));--gray:color-mix(in srgb,var(--mix) 52%,var(--bg));
--blue:var(--in-blue,#2b62c9);--orange:var(--in-orange,#d9822b);--green:var(--in-green,#2c8a5a);--purple:var(--in-purple,#8250c4);--red:var(--in-red,#c9344f);--lit:var(--in-lit,var(--blue));--tint:color-mix(in srgb,var(--lit) 19%,var(--bg));
color:var(--ink);font-size:15px;line-height:1.45;font-weight:600;font-style:normal;letter-spacing:normal;word-spacing:normal;text-transform:none;text-align:left;text-indent:0;white-space:normal;text-shadow:none;font-variant-numeric:tabular-nums lining-nums}
.in.dk{--mix:#8fa3c4;--rest:color-mix(in srgb,var(--mix) 55%,var(--bg));--blue:var(--in-blue,#6c9cf0);--green:var(--in-green,#3fa372);--purple:var(--in-purple,#a583e6);--red:var(--in-red,#e2607a);--tint:color-mix(in srgb,var(--lit) 25%,var(--bg))}
*{box-sizing:border-box}
.t{font-size:18px;font-weight:800;line-height:1.3;text-wrap:balance}
.h,.n{color:var(--dim);font-size:14px;max-width:44em}
.t+.h{margin-top:2px}.b{margin-top:14px}.b:first-child{margin-top:0}.n{margin-top:12px;font-size:13px}
svg{display:block;max-width:100%;height:auto;overflow:visible;font-family:inherit;user-select:none;-webkit-user-select:none}
text{white-space:pre}
.halo{paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round}
.mono,code,pre{font-family:var(--in-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace)}
code,pre{font-weight:500}code{font-size:.92em;background:var(--panel);padding:.1em .3em;border-radius:3px}
a{color:inherit;text-underline-offset:2px}
b{font-weight:800}
.cw{font-weight:700;white-space:nowrap}.cw+.cw{margin-left:.7em}.row .cw+.cw{margin-left:0}.cw::before{content:"";display:inline-block;width:.62em;height:.62em;border-radius:50%;background:var(--c);margin-right:.3em}
.sw{display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--c);margin-right:6px;flex:none}
button{font:inherit;font-size:14px;font-weight:700;color:var(--ink);background:var(--box);border:0;border-radius:9px;padding:6px 14px;min-height:36px;margin:0;cursor:pointer;text-align:inherit;line-height:1.35}
button:hover:not(:disabled){background:var(--line)}
button:disabled{opacity:.45;cursor:default}
button.p,.seg button[aria-pressed=true],.pk[aria-pressed=true]{background:var(--ink);color:var(--bg)}
button.p:hover:not(:disabled),.seg button[aria-pressed=true]:hover,.pk[aria-pressed=true]:hover{background:color-mix(in srgb,var(--ink) 85%,var(--bg))}
.row{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}
.seg{display:inline-flex;flex-wrap:wrap;background:var(--box);border-radius:9px}
[data-act],[data-hov][tabindex]{cursor:pointer}[data-act]:disabled{cursor:default}
:focus{outline:none}
button:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.bar{margin-top:14px}
ol.st{list-style:none;margin:10px 0 0;padding:0}
ol.st button{display:flex;gap:10px;width:100%;background:none;color:var(--dim);padding:6px 10px;font-size:15px;font-weight:600;min-height:0}
ol.st button:hover:not(:disabled){background:var(--panel)}
ol.st i{font-style:normal;flex:none;min-width:1.4em;font-weight:800}
ol.st button[aria-current],ol.st button[aria-current]:hover:not(:disabled){background:var(--tint);color:var(--ink)}
.stk{display:grid;margin-top:10px}.stk>*{grid-area:1/1;visibility:hidden}.stk>.on{visibility:visible}
.lg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;margin-bottom:8px}.lg span{display:inline-flex;align-items:center}
.dl{margin:14px 0 0;padding:0;list-style:none;font-size:14px}.dl li{padding:5px 10px;border-radius:9px;color:var(--dim)}.dl li b{color:var(--ink)}.dl li.on{background:var(--tint);color:var(--ink)}
.big{font-size:22px;font-weight:800;line-height:1.25}
.err{background:color-mix(in srgb,var(--red) 16%,var(--bg));border-radius:9px;padding:10px 12px;font-size:14px}
:host([bare]) .t,:host([bare]) .h,:host([bare]) .n,:host([bare]) .bar,:host([bare]) ol.st,:host([bare]) .stk{display:none}:host([bare]) .b{margin-top:0}
`;
K.CSS = CSS;
K.events = [];

// ---------- the base element ----------
const Host = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// One curve for everything: leaves at once, settles gently
const ease = (K.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.12 ? t * t * 8.95 : 1 - 0.8711 * ((1 - t) / 0.88) ** 2.17));
K.MOVE = 240; // a change of place, size or value
K.DRAW = 600; // a line drawn as an answer
K.HOP = 400; // along one arrow and around its box
K.DASH = [7, 5];
const later = K.later = (f) => (document.hidden ? setTimeout(() => f(performance.now()), 16) : requestAnimationFrame(f));
let ctx, sheet;
const pen = () => (ctx ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
const rgb = (c) => {
  const p = pen();
  p.canvas.width = p.canvas.height = 1;
  p.fillStyle = c;
  p.fillRect(0, 0, 1, 1);
  return p.getImageData(0, 0, 1, 1).data;
};
const lum = ([r, g, b]) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;

K.Base = class extends Host {
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    this.st = {};
    this._a = {};
    this._i = 0;
    this.visit = 0; // goes up on every step change, so a step's animation can restart
    this.$ = document.createElement('div');
    this.$.className = 'in';
    sheet ||= new CSSStyleSheet();
    if (sheet._ !== K.CSS) sheet.replaceSync((sheet._ = K.CSS));
    const own = new CSSStyleSheet();
    own.replaceSync(this.constructor.css || '');
    s.adoptedStyleSheets = [sheet, own];
    s.append(this.$);
    this._events(s);
  }
  connectedCallback() {
    if (Object.hasOwn(this, 'data')) { const v = this.data; delete this.data; this.data = v; }
    if (document.readyState === 'loading') return document.addEventListener('DOMContentLoaded', () => this.isConnected && this._start(), { once: true });
    this._start();
  }
  _start() {
    if (this._ro) return;
    if (!this._set) this._read();
    if (this.hasAttribute('step')) this._i = clamp(+this.getAttribute('step') || 0, 0, Math.max(0, this.count() - 1));
    this._ro = new ResizeObserver(() => { const w = this._width(); if (w && w !== this.w) this._draw(); });
    this._ro.observe(this.$);
    this._mo = new MutationObserver(() => { if (!this._set) { this._read(); this._draw(); } });
    this._mo.observe(this, { childList: true, characterData: true, subtree: !this.constructor.slotted });
    this._io = new IntersectionObserver(([e]) => { this.vis = e.isIntersecting; if (this.vis) this.redraw(); });
    this._io.observe(this);
    this._th = () => { this._theme(); this.redraw(); setTimeout(() => { this._theme(); this.redraw(); }, 450); };
    this._tm = new MutationObserver(this._th);
    for (const n of [document.documentElement, document.body]) this._tm.observe(n, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    this._mq = matchMedia('(prefers-color-scheme:dark)');
    this._mq.addEventListener('change', this._th);
    this._theme();
    this._draw();
    document.fonts?.ready.then(() => this.isConnected && this.redraw());
  }
  disconnectedCallback() {
    this.stop();
    for (const o of [this._ro, this._mo, this._io, this._tm]) o?.disconnect();
    this._mq?.removeEventListener('change', this._th);
    this._ro = null;
  }
  _read() {
    const C = this.constructor, s = this.querySelector(':scope>script[type="application/json"]');
    const raw = s ? s.textContent : this.getAttribute('data') || (C.slotted ? '{}' : this.textContent);
    this._err = null;
    if (!raw.trim()) { this._d = {}; this._err = 'No data. Put the JSON between the tags.'; return; }
    try { this._use(JSON.parse(raw)); } catch (e) { this._d = {}; this._err = 'The JSON could not be read. ' + e.message; }
  }
  _use(d) {
    this._d = d;
    this._err = K.check(this.localName.slice(3), d);
    this.st = {};
    this._a = {};
    this._i = 0;
    if (!this._err) this.init?.(d);
  }
  get data() { return this._d; }
  set data(d) { this._set = true; this._use(d); if (this._ro) this._draw(); }
  // steps
  count() { return this._d?.steps?.length || 0; }
  texts() { return (this._d.steps || []).map((s) => s.text ?? s); }
  get step() { return this._i; }
  set step(i) {
    const n = this.count(), loop = this.constructor.loop;
    i = loop && n ? ((Math.round(i) % n) + n) % n : clamp(Math.round(i), 0, Math.max(0, n - 1));
    if (i === this._i) return;
    this.from = this._i;
    this._i = i;
    this.visit++;
    this.onstep?.(i);
    this.redraw();
    this.emit({ step: i });
  }
  play() {
    const loop = this.constructor.loop;
    if (!loop && this._i >= this.count() - 1) this.step = 0;
    this.playing = true;
    const go = () => {
      const words = plain(this.texts()[this._i]).split(' ').length;
      this._t = setTimeout(() => {
        if (this.vis === false) return go();
        this.step = this._i + 1;
        if (!loop && this._i >= this.count() - 1) { this.playing = false; this.redraw(); } else go();
      }, Math.max(this.pace || 1700, this.pace ? 0 : words * 230, (this.span?.(this._i) || 0) + (this.pace ? 0 : 700)));
    };
    go();
    this.redraw();
  }
  stop() { clearTimeout(this._t); if (this.playing) { this.playing = false; this.redraw(); } }
  emit(detail) { this.dispatchEvent(new CustomEvent('in-change', { detail, bubbles: true, composed: true })); }
  // look
  _width() { return Math.floor(Math.min(this.$.clientWidth, this.constructor.max || 780)); }
  _theme() {
    let n = this, bg;
    while (n && !bg) {
      const c = getComputedStyle(n).backgroundColor, v = rgb(c);
      if (v[3] > 200) bg = c;
      n = n.parentElement || n.getRootNode().host;
    }
    const cs = getComputedStyle(this), ink = cs.getPropertyValue('--in-ink').trim() || cs.color;
    bg = cs.getPropertyValue('--in-bg').trim() || bg || (lum(rgb(ink)) > 0.6 ? '#16181c' : '#fff');
    this.$.style.setProperty('--ink', ink);
    this.$.style.setProperty('--bg', bg);
    this.$.classList.toggle('dk', lum(rgb(bg)) < 0.45);
    this._font = cs.getPropertyValue('--in-font').trim() || `Nunito,${cs.fontFamily}`;
    this.$.style.fontFamily = this._font;
  }
  tw(s, z = 14, w = 600) { const p = pen(); p.font = `${w} ${z}px ${this._font}`; return p.measureText(plain(s)).width; }
  // the same in monospace
  mw(s, z = 13, w = 600) { const f = this._font; this._font = getComputedStyle(this).getPropertyValue('--in-mono').trim() || 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'; const v = this.tw(s, z, w); this._font = f; return v; }
  wrap(s, max, z = 14, w = 600) {
    const out = [];
    for (const para of plain(s).split('\n')) {
      let l = '';
      for (const word of para.split(/\s+/)) {
        const t = l ? l + ' ' + word : word;
        if (l && this.tw(t, z, w) > max) { out.push(l); l = word; } else l = t;
      }
      out.push(l);
    }
    return out;
  }
  // An animated value: returns where it is now and keeps redrawing until it reaches the target.
  a(k, to, ms = K.MOVE, from = to, linear) {
    let s = this._a[k];
    if (!s) { s = this._a[k] = { f: from, to: from, t: 0, ms }; }
    if (s.to !== to) { s.f = this._val(s, linear); s.to = to; s.t = performance.now(); s.ms = ms; }
    const v = this._val(s, linear);
    if (v !== s.to) this.redraw();
    return v;
  }
  _val(s, linear) {
    const p = still() || !s.ms ? 1 : (performance.now() - s.t) / s.ms;
    return p >= 1 ? s.to : s.f + (s.to - s.f) * (linear ? Math.max(0, p) : ease(Math.max(0, p)));
  }
  redraw() { if (!this._q && this._ro) { this._q = 1; later(() => { this._q = 0; if (this._ro) this._draw(); }); } }
  _draw() {
    const d = this._d, C = this.constructor, w = (this.w = this._width());
    if (!w) return;
    let h;
    if (!this._err) {
      try {
        const body = this.view(d, w), hint = d.hint ?? (typeof C.hint === 'function' ? C.hint(d) : C.hint);
        h = (d.title ? `<div class="t">${K.rich(d.title)}</div>` : '') + (hint ? `<div class="h">${K.rich(hint)}</div>` : '') + `<div class="b">${body}</div>` + this._steps() + (d.note ? `<div class="n">${K.rich(d.note)}</div>` : '');
      } catch (e) { this._err = e.message; console.error(this.localName, e); }
    }
    if (this._err) h = `<div class="err"><b>${this.localName}</b>: ${esc(this._err)}</div>`;
    const t = document.createElement('template');
    t.innerHTML = h;
    morph(this.$, t.content);
    this.after?.();
  }
  _steps() {
    if (this.constructor.nobar) return '';
    const n = this.count(), i = this._i;
    if (n < 2) return n ? `<div class="stk"><div class="on">${K.rich(this.texts()[0])}</div></div>` : '';
    const tx = this.texts(), loop = this.constructor.loop;
    const bar = `<div class="bar row"><button data-act="_back"${i || loop ? '' : ' disabled'}>Back</button><button class="p" data-act="_next"${i < n - 1 || loop ? '' : ' disabled'}>Next</button><button data-act="_play">${this.playing ? 'Pause' : 'Play'}</button><span style="color:var(--dim);font-size:14px">${i + 1} of ${n}</span></div>`;
    if (!tx.some(Boolean)) return bar;
    // Up to eight steps are all listed, so the text can be read without pressing anything.
    if (n <= 8) return bar + `<ol class="st">${tx.map((s, j) => `<li><button data-act="_go" data-arg="${j}"${j === i ? ' aria-current="step"' : ''}><i>${j + 1}</i><span>${K.rich(s)}</span></button></li>`).join('')}</ol>`;
    return bar + `<div class="stk" aria-live="polite">${tx.map((s, j) => `<div class="${j === i ? 'on' : ''}">${K.rich(s)}</div>`).join('')}</div>`;
  }
  _events(s) {
    const near = (e, q) => e.target.closest?.(q);
    // dragging and sliders add theirs, when the diagram has them
    for (const f of K.events) f(this, s, near);
    s.addEventListener('click', (e) => {
      const b = near(e, '[data-act]');
      if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      const { act, arg } = b.dataset;
      const own = { _back: () => (this.step -= 1), _next: () => (this.step += 1), _go: () => { if (+arg === this._i) { this.visit++; this.onstep?.(this._i); } else this.step = +arg; }, _play: () => (this.playing ? 0 : this.play()) }[act];
      const was = this.playing;
      if (act !== '_play' || was) this.stop();
      if (own) { if (!(act === '_play' && was)) own(); } else this.act?.(act, arg, e);
      this.redraw();
    });
    s.addEventListener('keydown', (e) => {
      const b = near(e, '[data-act]');
      if (b && b.localName !== 'button' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }
    });
    for (const ev of ['pointerover', 'focusin'])
      s.addEventListener(ev, (e) => { const h = near(e, '[data-hov]')?.dataset.hov ?? null; if (h !== (this.hov ?? null) && !this._drag && (ev === 'pointerover' ? e.pointerType !== 'touch' : near(e, '[data-hov]')?.matches(':focus-visible'))) { this.hov = h; this.redraw(); } });
    s.addEventListener('pointerleave', () => { if (this.hov != null) { this.hov = null; this.redraw(); } });
    this.$.addEventListener('pointerleave', () => { if (this.hov != null) { this.hov = null; this.redraw(); } });
  }
};

// A message if the data is wrong, else null. Also used by the command line, so it must not touch the DOM.
K.check = (name, d) => {
  const C = K.defs[name];
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'The data must be a JSON object.';
  for (const k of C.need || []) if (d[k] == null) return `"${k}" is missing.`;
  if (d.steps != null && !Array.isArray(d.steps)) return '"steps" must be a list.';
  // a colour that does not exist would quietly turn into ink or gray
  let bad;
  const look = (v, k) => { if (bad || !v || typeof v !== 'object') { if (k === 'color' && v && !NAMES.includes(v)) bad = v; return; } for (const [q, x] of Object.entries(v)) look(x, k === 'colors' ? 'color' : q); };
  look(d);
  for (const c of C.hues?.(d) || []) if (c && !NAMES.includes(c)) bad ??= c;
  if (bad) return `"${bad}" is not a colour. Use: ${NAMES.join(', ')}.`;
  for (const n of Object.values((C.kinds && d.nodes) || {})) if (n.kind && !['store', 'queue', 'person', 'external'].includes(n.kind)) return `"${n.kind}" is not a kind. Use: store, queue, person, external.`;
  try { return C.check?.(d) || null; } catch (e) { return e.message; }
};
K.def = (name, C) => {
  if (K.defs[name]) return;
  K.defs[name] = C;
  if (inDoc && !customElements.get('in-' + name)) customElements.define('in-' + name, C);
};
}
