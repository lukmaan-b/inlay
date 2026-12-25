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
K.snap = (v, min, max, step) => clamp(+(min + Math.round((v - min) / step) * step).toFixed(10), min, max);
K.num = (v, big) => {
  const a = Math.abs(v);
  if (big && a >= 1e4) {
    const [n, u] = a >= 1e12 ? [1e12, 'T'] : a >= 1e9 ? [1e9, 'bn'] : a >= 1e6 ? [1e6, 'M'] : [1e3, 'k'];
    return +(v / n).toPrecision(3) + u;
  }
  const dp = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 || a === 0 ? 2 : Math.min(8, 1 - Math.floor(Math.log10(a)));
  return (+v.toFixed(dp)).toLocaleString('en', { maximumFractionDigits: dp });
};
K.fmt = (v, unit = '', big) => {
  let n = K.num(v, big);
  if (!unit) return n;
  if (/^[£$€]$/.test(unit) && v % 1 && Math.abs(v) < 1000) n = v.toFixed(2);
  if (/^[£$€¥]$/.test(unit)) return (v < 0 ? '−' : '') + unit + n.replace('-', '');
  return n + (/^[%°]/.test(unit) ? unit : ' ' + unit);
};
K.ticks = (lo, hi, n = 5) => {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw));
  const s = [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= raw * 0.999);
  const out = [];
  for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(+v.toPrecision(12));
  return out;
};
K.rng = (seed = 1) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
K.pairs = (o) => (Array.isArray(o) ? o : Object.entries(o || {}));

// ---------- expressions: "a * x^2 + sin(x)". A parser, so nothing is ever evaluated as code. ----------
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, pow: Math.pow, sign: Math.sign, if: (c, a, b) => (c ? a : b) };
const CONST = { pi: Math.PI, e: Math.E };
K.expr = (src) => {
  const tk = String(src).match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-zA-Z_]\w*|<=|>=|==|!=|[-+*/^%(),<>]|\S/g) || [];
  const used = new Set();
  let i = 0;
  const bad = (m) => { throw new Error(`${m} in "${src}"`); };
  const LV = [['<', '>', '<=', '>=', '==', '!='], ['+', '-'], ['*', '/', '%']];
  const OP = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b, '^': (a, b) => a ** b, '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) };
  const bin = (l) => {
    if (l === LV.length) return unary();
    let a = bin(l + 1);
    while (LV[l].includes(tk[i])) { const f = OP[tk[i++]], x = a, y = bin(l + 1); a = (v) => f(x(v), y(v)); }
    return a;
  };
  const unary = () => {
    if (tk[i] === '-') { i++; const x = unary(); return (v) => -x(v); }
    const b = atom();
    if (tk[i] === '^') { i++; const p = unary(); return (v) => b(v) ** p(v); }
    return b;
  };
  const atom = () => {
    const t = tk[i++];
    if (t === undefined) bad('Unexpected end');
    if (/^[\d.]/.test(t)) return () => +t;
    if (t === '(') { const x = bin(0); if (tk[i++] !== ')') bad('Missing )'); return x; }
    if (!/^[a-zA-Z_]/.test(t)) bad(`Unexpected ${t}`);
    if (tk[i] === '(') {
      const f = Object.hasOwn(FN, t) ? FN[t] : bad(`Unknown function ${t}`), args = [];
      i++;
      do args.push(bin(0)); while (tk[i++] === ',');
      if (tk[i - 1] !== ')') bad('Missing )');
      return (v) => f(...args.map((a) => a(v)));
    }
    used.add(t);
    return (v) => (Object.hasOwn(v, t) ? +v[t] : Object.hasOwn(CONST, t) ? CONST[t] : NaN);
  };
  const f = bin(0);
  if (i < tk.length) bad(`Unexpected ${tk[i]}`);
  f.vars = [...used].filter((u) => !Object.hasOwn(CONST, u));
  return f;
};

// ---------- terse edges: "a>b: label", "a~b" (soft) ----------
K.edge = (s) => {
  if (typeof s === 'object') return s;
  const m = String(s).match(/^\s*([^>~:]+?)\s*(>|~>|~)\s*([^:]+?)\s*(?::\s*([\s\S]*))?$/);
  return m ? { a: m[1], b: m[3], soft: m[2] !== '>', label: m[4] || '' } : null;
};
// Problems with a list of edges against a set of known ids.
K.edgeErr = (list, ids, key) => {
  if (!Array.isArray(list)) return `"${key}" must be a list like ["a>b: label"]`;
  for (const s of list) {
    const e = K.edge(s);
    if (!e) return `Cannot read ${JSON.stringify(s)} in "${key}". Write "from>to: label"`;
    for (const n of [e.a, e.b]) if (!ids.includes(n)) return `"${n}" is used in "${key}" but not defined. Defined: ${ids.join(', ')}`;
  }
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
K.arrow = (x, y, ang, c = 'ink', z = 10) => {
  const p = (d, s) => `${r1(x + Math.cos(ang + d) * s)},${r1(y + Math.sin(ang + d) * s)}`;
  return `<path d="M${r1(x)},${r1(y)}L${p(2.7, z)}L${p(-2.7, z)}Z" style="fill:${K.col(c)}"/>`;
};
K.line = (x1, y1, x2, y2, c = 'line', w = 1, dash) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" style="stroke:${K.col(c)}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
K.rect = (x, y, w, h, fill, o = {}) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${o.r ?? 4}" style="fill:${fill}${o.s ? `;stroke:${o.s}` : ''}"${o.s ? ` stroke-width="${o.sw || 1.5}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.o != null ? ` opacity="${r1(o.o)}"` : ''}${o.x || ''}/>`;
K.svg = (w, h, inner, label = 'Diagram') => `<svg viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" role="group" aria-label="${esc(plain(label))}">${inner}</svg>`;
// Everything that can be dragged looks like this: solid ink.
K.knob = (n, x, y, o) =>
  `<g class="knob" data-drag="${n}" data-arg="${esc(o.arg ?? '')}" data-x="${r1(x)}" data-y="${r1(y)}" data-v="${o.v}" data-step="${o.step}" data-min="${o.min}" data-max="${o.max}" tabindex="0" role="slider" aria-label="${esc(plain(o.label))}" aria-valuemin="${o.min}" aria-valuemax="${o.max}" aria-valuenow="${r1(o.v)}" aria-valuetext="${esc(o.text ?? K.num(o.v))}"><circle cx="${r1(x)}" cy="${r1(y)}" r="22" fill="transparent"/><circle class="ring" cx="${r1(x)}" cy="${r1(y)}" r="13"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${o.r || 8}" style="fill:var(--ink);stroke:var(--bg)" stroke-width="2"/></g>`;
K.btn = (act, arg, label, o = {}) => `data-act="${act}" data-arg="${esc(arg)}" tabindex="0" role="button" aria-label="${esc(plain(label))}"${o.on != null ? ` aria-pressed="${!!o.on}"` : ''}`;
K.seg = (act, opts, cur, label = '') =>
  `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button data-act="${act}" data-arg="${esc(v)}" aria-pressed="${v === cur}">${K.rich(t)}</button>`).join('')}</div>`;
K.slider = (n, o) =>
  `<label class="sl"><span>${K.rich(o.label)}</span><input type="range" data-bind="${n}" data-arg="${esc(o.arg ?? '')}" min="${o.min}" max="${o.max}" step="${o.step ?? 1}" value="${o.v}" aria-valuetext="${esc(o.text)}"><output>${esc(o.text)}</output></label>`;

// ---------- lines of code ----------
K.lines = (c) => (Array.isArray(c) ? c : String(c).replace(/^\n|\n\s*$/g, '').split('\n'));
// "2", "2-4" or "1,3" as a list of numbers
K.span = (l) => String(l ?? '').split(',').filter(Boolean).flatMap((p) => { const [a, b] = p.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); });
K.spanErr = (d) => { const n = K.lines(d.code).length; for (const [i, s] of d.steps.entries()) for (const l of K.span(s.lines)) if (!(l >= 1 && l <= n)) return `Step ${i + 1} points at line ${l}, but the code has ${n} lines (counting from 1).`; };
K.pre = (code, on) => { on = new Set(K.span(on)); return `<pre tabindex="0">${K.lines(code).map((l, i) => { const m = l.match(/(^|\s)(\/\/|#(?!\w)|--\s)/), k = m ? m.index + m[1].length : l.length; return `<div class="${on.has(i + 1) ? 'on' : ''}"><i>${i + 1}</i>${esc(l.slice(0, k))}${m ? `<s>${esc(l.slice(k))}</s>` : ''}</div>`; }).join('')}</pre>`; };
K.PRECSS = `
pre{margin:0;font-size:13.5px;line-height:1.65;overflow-x:auto;background:var(--panel);border-radius:9px;padding:10px 0;white-space:pre;tab-size:2}
pre div{padding:0 14px 0 0;min-width:max-content;}
pre i{font-style:normal;display:inline-block;width:2.6em;padding-right:1em;text-align:right;color:var(--dim);user-select:none}
pre .on{background:var(--tint)}
pre s{text-decoration:none;color:var(--dim)}`;

// ---------- movement along an arrow ----------
// The arrow itself never changes. A lit line runs along it, closes around the outline it arrives at, and stays lit.
const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const arc = K.arc = (cx, cy, rx, ry, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const q = a + ((b - a) * i) / n; return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)]; });
const H = Math.PI / 2;
// Closed outlines as points, clockwise
K.boxPts = (l, t, w, h, r = 6, b = r) => [...arc(l + r, t + r, r, r, 2 * H, 3 * H), ...arc(l + w - r, t + r, r, r, 3 * H, 4 * H), ...arc(l + w - b, t + h - b, b, b, 0, H), ...arc(l + b, t + h - b, b, b, H, 2 * H)];
K.ovalPts = (cx, cy, rx, ry = rx) => arc(cx, cy, rx, ry, 0, 4 * H, 40).slice(1);
K.canPts = (l, t, w, h) => [...arc(l + w / 2, t + 7, w / 2, 7, 2 * H, 4 * H, 24), ...arc(l + w / 2, t + h - 7, w / 2, 7, 0, 2 * H, 24)];
// The part `u` of an outline nearest to where the line came in, growing both ways until it closes.
K.ring = (P, [x, y], u = 1) => {
  if (u <= 0) return '';
  const S = [0], n = P.length;
  let best = Infinity, s0 = 0;
  P.forEach((a, i) => {
    const b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / q, 0, 1) : 0, far = Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y), len = Math.sqrt(q);
    if (far < best) { best = far; s0 = S[i] + len * k; }
    S.push(S[i] + len);
  });
  const L = S[n], at = (s) => { s = ((s % L) + L) % L; let i = 0; while (i < n - 1 && S[i + 1] < s) i++; const a = P[i], b = P[(i + 1) % n], k = (s - S[i]) / (S[i + 1] - S[i] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  let l = P;
  if (u < 1) {
    const a = s0 - (L * u) / 2, b = s0 + (L * u) / 2;
    l = [at(a)];
    for (let k = -1; k < 2; k++) for (let i = 0; i < n; i++) if (S[i] + k * L > a && S[i] + k * L < b) l.push(P[i]);
    l.push(at(b));
  }
  return `<path class="lit" d="M${l.map((p) => p.map(r1)).join('L')}${u < 1 ? '' : 'Z'}"/>`;
};
// The stretch from a to b (in px) of a path, keeping its dashes if it has them.
K.DASH = [7, 5];
K.beam = (d, a, b, soft) => {
  if (b - a < 0.3) return '';
  const D = [0, a], [on, off] = K.DASH;
  if (soft) { D.length = 0; let at = 0; for (let s = Math.floor(a / (on + off)) * (on + off); s < b; s += on + off) { const p = Math.max(a, s), q = Math.min(b, s + on); if (q > p) { if (!D.length) D.push(0); D.push(p - at, q - p); at = q; } } D.push(9999); if (D.length % 2) D.push(0); }
  else D.push(b - a, 9999);
  return `<path class="lit" d="${d}" stroke-dasharray="${D.map(r1).join(' ')}"/>`;
};
// hops: { d, len, rev, soft, tip: [x, y, angle], to: outline, in: [x, y], id }. t runs from 0 to the number of hops.
// `one` keeps only the last box lit. Returns what goes over the lines, what goes over the boxes, and how far each box is filled.
K.HOP = 400;
const around = (P) => P.reduce((n, a, i) => { const b = P[(i + 1) % P.length]; return n + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
K.trace = (hops, t, one) => {
  const at = Math.min(hops.length - 1, Math.floor(t)), fill = {};
  let on = '', over = '';
  hops.slice(0, at + 1).forEach((h, i) => {
    // the outline closes from both sides, so half of it is the distance left: the line keeps its speed at the box
    const u = i < at ? 1 : t - i, wrap = around(h.to) / 2, s = u >= 1 ? Infinity : K.ease(u) * (h.len + wrap), end = h.len - (h.tip ? 5 : 0), head = Math.min(end, s);
    // an arrow or box that the route comes back to is cleared before it is drawn again
    const later = (same) => hops.slice(i + 1, at + 1).some(same);
    if (!later((q) => q.d === h.d)) {
      // going back along an arrow, the line starts behind its head and gets a head of its own
      if (h.rev) on += K.beam(h.d, h.len - head, h.len - (h.bare ? 0 : 10), h.soft); else on += K.beam(h.d, 0, head, h.soft);
      if (h.tip && s >= end) on += K.arrow(...h.tip, 'lit', h.z || 12);
    }
    if (later((q) => one || q.id === h.id)) return;
    over += K.ring(h.to, h.in, s === Infinity ? 1 : clamp((s - h.len) / wrap, 0, 1));
    fill[h.id] = part(u, 0.78, 1);
  });
  return [on, over, fill];
};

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
.lit{fill:none;stroke:var(--lit);stroke-width:4;stroke-linecap:butt;stroke-linejoin:round;pointer-events:none}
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
.knob{cursor:grab;touch-action:none}.knob:active{cursor:grabbing}.knob:focus-visible{outline:none}
.ring{fill:none;stroke:none}.knob:hover .ring,.drag .knob .ring{stroke:var(--rest);stroke-width:3}.knob:focus-visible .ring{stroke:var(--blue);stroke-width:2.5}
.track{cursor:pointer;touch-action:pan-y}
.sl{display:grid;grid-template-columns:minmax(90px,max-content) minmax(100px,320px) max-content;gap:4px 14px;align-items:center;font-size:14px;margin:4px 0}
.sl output{font-weight:700;min-width:4.5em}
.sls{margin-top:14px;display:grid;grid-template-columns:minmax(90px,max-content) minmax(100px,320px) max-content;column-gap:14px}.sls .sl{display:grid;grid-column:1/-1;grid-template-columns:subgrid}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;background:none;cursor:pointer;border-radius:4px}
input[type=range]::-webkit-slider-runnable-track{height:5px;background:var(--rest);border-radius:3px}
input[type=range]::-moz-range-track{height:5px;background:var(--rest);border-radius:3px}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--ink);border:2px solid var(--bg);margin-top:-6.5px;cursor:grab}
input[type=range]::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:var(--ink);border:2px solid var(--bg);cursor:grab}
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

// ---------- the base element ----------
const Host = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// One curve for everything: leaves at once, settles gently
const ease = (K.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.12 ? t * t * 8.95 : 1 - 0.8711 * ((1 - t) / 0.88) ** 2.17));
K.CURVE = `linear(${Array.from({ length: 21 }, (_, i) => +K.ease(i / 20).toFixed(3))})`;
K.MOVE = 240; // a change of place, size or value
K.DRAW = 600; // a line drawn as an answer
const later = (f) => (document.hidden ? setTimeout(() => f(performance.now()), 16) : requestAnimationFrame(f));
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
    sheet ||= Object.assign(new CSSStyleSheet(), { _: 0 });
    if (!sheet._) { sheet.replaceSync(CSS); sheet._ = 1; }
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
  // text cut to a width, in monospace
  fit(v, max, z = 13, k = 600) { v = String(v); if (this.mw(v, z, k) <= max) return v; while (v && this.mw(v + '…', z, k) > max) v = v.slice(0, -1); return v + '…'; }
  // the same for monospace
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
  // Runs `tick(dt)` every frame while this.running and on screen.
  run(on) {
    this.running = on;
    let last;
    const f = (t) => {
      if (!this.running || !this.isConnected) return;
      if (this.vis !== false) { this.tick(Math.min(0.05, (t - (last ?? t)) / 1000)); this._draw(); }
      last = t;
      later(f);
    };
    if (on) later(f);
    this.redraw();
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
      const k = near(e, '[data-drag]');
      if (k?.dataset.step) {
        const D = k.dataset, st = +D.step * (e.shiftKey || /Page/.test(e.key) ? 5 : 1);
        const to = { ArrowRight: +D.v + st, ArrowUp: +D.v + st, PageUp: +D.v + st, ArrowLeft: +D.v - st, ArrowDown: +D.v - st, PageDown: +D.v - st, Home: +D.min, End: +D.max }[e.key];
        if (to == null) return;
        e.preventDefault();
        this.set(D.drag, clamp(+to.toFixed(10), +D.min, +D.max), D.arg);
        return this.redraw();
      }
      const b = near(e, '[data-act]');
      if (b && b.localName !== 'button' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }
    });
    s.addEventListener('input', (e) => { const b = near(e, '[data-bind]'); if (b) { this.set(b.dataset.bind, +b.value, b.dataset.arg); this.redraw(); } });
    for (const ev of ['pointerover', 'focusin'])
      s.addEventListener(ev, (e) => { const h = near(e, '[data-hov]')?.dataset.hov ?? null; if (h !== (this.hov ?? null) && !this._drag && (ev === 'pointerover' ? e.pointerType !== 'touch' : near(e, '[data-hov]')?.matches(':focus-visible'))) { this.hov = h; this.redraw(); } });
    s.addEventListener('pointerleave', () => { if (this.hov != null) { this.hov = null; this.redraw(); } });
    this.$.addEventListener('pointerleave', () => { if (this.hov != null) { this.hov = null; this.redraw(); } });
    // Dragging. `move` gets coordinates in the drawing's own units, with the grab offset kept.
    const at = (e, box) => { const r = box.getBoundingClientRect(), vb = box.viewBox?.baseVal, k = vb ? vb.width / r.width : box.offsetWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    s.addEventListener('pointerdown', (e) => {
      const k = near(e, '[data-drag]'), t = !k && near(e, '[data-track]');
      if (e.button || (!k && !t)) return;
      this.stop();
      const el = k || t, box = el.closest('svg') || el.closest('[data-box]') || el, [x, y] = at(e, box), D = el.dataset;
      this._drag = { id: e.pointerId, box, n: D.drag || D.track, arg: D.arg, ox: k && D.x ? +D.x - x : 0, oy: k && D.y ? +D.y - y : 0, touch: t && e.pointerType === 'touch', x, y };
      this.$.classList.add('drag');
      if (!this._drag.touch) { try { this.$.setPointerCapture(e.pointerId); } catch {} }
      if (k) (k.focus({ preventScroll: true, focusVisible: false }), e.preventDefault());
      if (t) { this.move(D.track, x, y, D.arg, 'start'); this.redraw(); }
    });
    s.addEventListener('pointermove', (e) => {
      const g = this._drag;
      if (!g || g.id !== e.pointerId) return;
      const [x, y] = at(e, g.box);
      if (Math.hypot(x - g.x, y - g.y) > 4) g.moved = 1;
      this.move(g.n, x + g.ox, y + g.oy, g.arg, 'move');
      this.redraw();
    });
    for (const ev of ['pointerup', 'pointercancel'])
      s.addEventListener(ev, (e) => { const g = this._drag; if (g?.id === e.pointerId) { this._drag = null; this.$.classList.remove('drag'); const [x, y] = at(e, g.box); this.drop?.(g.n, x + g.ox, y + g.oy, g.arg, g.moved); this.redraw(); } });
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
