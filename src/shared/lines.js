// Lines of code: showing them, and pointing at some of them.
if (!InlayKit.lines) {
const K = InlayKit;
const { esc } = K;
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
// text cut to a width, in monospace
K.Base.prototype.fit = function (v, max, z = 13, k = 600) { v = String(v); if (this.mw(v, z, k) <= max) return v; while (v && this.mw(v + '…', z, k) > max) v = v.slice(0, -1); return v + '…'; };
}
