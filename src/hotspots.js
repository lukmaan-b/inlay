{
const K = InlayKit;
K.def('hotspots', class extends K.Base {
  static slotted = true;
  static need = ['spots'];
  static check(d) { for (const s of d.spots) if (!(s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100)) return `"${s.label}" needs "x" and "y" from 0 to 100, in percent of the picture.`; }
  static hint = 'Click a number to find it in the list, or a line in the list to find it in the picture.';
  static css = `
.hs{display:grid;gap:14px 24px}.hs.v{grid-template-columns:minmax(0,3fr) minmax(200px,2fr);align-items:start}
.im{position:relative}::slotted(:not(script)){display:block;width:100%;height:auto;margin:0!important;max-width:none!important}
.m{position:absolute;width:28px;height:28px;min-height:0;padding:0;margin:-14px 0 0 -14px;border-radius:50%;text-align:center;font-weight:800;background:var(--box);color:var(--ink);border:2.4px solid var(--bg)}
.m::after{content:"";position:absolute;inset:-9px;border-radius:50%}
.m[aria-pressed=true],.m:hover:not(:disabled){background:var(--tint);border:4px solid var(--lit)}
ol.st{margin:0}`;
  act(_, i) { this.st.sel = this.st.sel === +i ? null : +i; this.emit({ spot: this.st.sel }); }
  view(d, w) {
    const cur = this.hov != null ? +this.hov : this.st.sel;
    return `<div class="hs${w > 600 ? ' v' : ''}"><div class="im"><slot></slot>${d.spots.map((s, i) => `<button class="m" style="left:${s.x}%;top:${s.y}%" data-hov="${i}" data-act="s" data-arg="${i}" aria-pressed="${cur === i}" aria-label="${i + 1}, ${K.esc(K.plain(s.label))}">${i + 1}</button>`).join('')}</div><ol class="st">${d.spots.map((s, i) => `<li><button data-hov="${i}" data-act="s" data-arg="${i}"${cur === i ? ' aria-current="true"' : ''}><i>${i + 1}</i><span><b style="color:var(--ink)">${K.rich(s.label)}.</b> ${K.rich(s.text || '')}</span></button></li>`).join('')}</ol></div>`;
  }
});
}
