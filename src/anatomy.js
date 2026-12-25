{
const K = InlayKit, HUES = ['orange', 'green', 'purple', 'blue'];
// the text cut into its parts and what is between them
const cut = (d) => { const out = []; let at = 0; d.parts.forEach(([t], i) => { const k = d.text.indexOf(t, at); if (k > at) out.push([d.text.slice(at, k)]); out.push([t, i]); at = k + t.length; }); if (at < d.text.length) out.push([d.text.slice(at)]); return out; };
K.def('anatomy', class extends K.Base {
  static need = ['text', 'parts'];
  static check(d) {
    let at = 0;
    for (const p of d.parts) {
      if (!Array.isArray(p) || !p[0] || !p[1]) return `Cannot read ${JSON.stringify(p)}. Write ["the part", "its name", "explanation", "colour"]`;
      const k = d.text.indexOf(p[0], at);
      if (k < 0) return `"${p[0]}" is not in the text${at ? ' after the part before it' : ''}. List the parts in the order they appear.`;
      at = k + p[0].length;
    }
  }
  static hues(d) { return d.parts.map((p) => p?.[3]); }
  static hint = 'Point at a part, or at its explanation.';
  static css = `
.tx{display:flex;flex-wrap:wrap;gap:10px 0;font-family:var(--in-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-weight:600;line-height:1.3}
.tx span{padding:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.tx button{background:none;padding:0 1px;min-height:0;display:flex;flex-direction:column;align-items:center;gap:4px;max-width:100%;font:inherit}
.tx button:hover:not(:disabled){background:none}
.tx b{font-weight:600;background:var(--c);border-radius:4px;padding:6px 5px;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left}
.tx [aria-pressed=true] b{outline:3px solid var(--ink);outline-offset:-3px}
.tx i,.ps i{font:800 13px/20px var(--f);font-style:normal;color:var(--ink)}
.ps{list-style:none;margin:14px 0 0;padding:0}
.ps button{display:grid;grid-template-columns:26px minmax(0,1fr);gap:0 10px;align-items:start;width:100%;background:none;padding:7px 10px;min-height:0;font-size:15px;font-weight:600;color:var(--dim)}
.ps button:hover:not(:disabled){background:var(--panel)}.ps [aria-pressed=true],.ps [aria-pressed=true]:hover:not(:disabled){background:var(--tint);color:var(--ink)}
.ps i{background:var(--c);border-radius:4px;text-align:center;margin-top:1px}.ps b{color:var(--ink)}`;
  act(_, i) { this.st.sel = this.st.sel === +i ? null : +i; this.emit({ part: this.st.sel }); }
  view(d, w) {
    const cur = this.hov != null ? +this.hov : this.st.sel, c = (i) => `--c:${K.tint(d.parts[i][3] || HUES[i % 4], 42)}`, z = K.clamp((w - 13 * d.parts.length) / (this.mw(d.text, 100) / 100), w < 480 ? 16 : 15, 24);
    const at = (i) => `data-hov="${i}" data-act="p" data-arg="${i}" aria-pressed="${cur === i}" style="${c(i)}"`;
    return `<div style="--f:${K.esc(this._font)}"><div class="tx" style="font-size:${K.r(z)}px">${cut(d).map(([t, i]) => (i == null ? `<span>${K.esc(t)}</span>` : `<button ${at(i)} aria-label="${K.esc(t)}, ${K.esc(K.plain(d.parts[i][1]))}"><b>${K.esc(t)}</b><i>${i + 1}</i></button>`)).join('')}</div><ol class="ps">${d.parts.map((p, i) => `<li><button ${at(i)}><i>${i + 1}</i><span><b>${K.rich(p[1])}.</b> ${K.rich(p[2] || '')}</span></button></li>`).join('')}</ol></div>`;
  }
});
}
