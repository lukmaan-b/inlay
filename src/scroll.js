{
const K = InlayKit;
K.def('scroll', class extends K.Base {
  static slotted = true;
  static hint = '';
  static max = 1100;
  static css = `
.s{display:grid;gap:0 40px}.s.w{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
.p{position:sticky;top:var(--in-top,0px);background:var(--bg);z-index:1;align-self:start;padding:12px 0}
.s.w .p{order:2;top:calc(var(--in-top,0px) + 12vh)}
::slotted(:not([slot])){min-height:var(--in-gap,62vh);border-left:4px solid var(--line);padding:0 0 0 16px;margin:0!important;display:block;box-sizing:border-box}
::slotted(.in-on){border-left-color:var(--lit)}
.s.w ::slotted(:not([slot]):last-of-type){min-height:70vh}`;
  secs() { return [...this.children].filter((c) => !c.slot && c.localName !== 'script'); }
  after() {
    if (this._so || !this.secs().length) return;
    const pick = () => {
      if (!this.isConnected) return removeEventListener('scroll', this._sf, true);
      const S = this.secs(), narrow = this.w <= 720, r0 = this.$.querySelector('.p').getBoundingClientRect(), line = narrow ? r0.bottom + 40 : innerHeight * 0.42;
      let i = 0;
      S.forEach((s, j) => { if (s.getBoundingClientRect().top <= line) i = j; });
      if (i === this.st.i) return;
      this.st.i = i;
      S.forEach((s, j) => s.classList.toggle('in-on', j === i));
      const st = this.querySelector('[slot=stage]');
      const v = +(S[i].dataset.step ?? i);
      if (st) { if (st.step === v) { st.onstep?.(v); st.redraw?.(); } else st.step = v; }
      this.emit({ section: i });
    };
    this._so = 1;
    this._sf = () => { cancelAnimationFrame(this._sq); this._sq = requestAnimationFrame(pick); };
    addEventListener('scroll', this._sf, { capture: true, passive: true });
    this.querySelector('[slot=stage]')?.setAttribute('bare', '');
    pick();
  }
  view(d, w) { return `<div class="s${w > 720 ? ' w' : ''}"><div class="p"><slot name="stage"></slot></div><div><slot></slot></div></div>`; }
});
}
