{
const K = InlayKit;
K.def('compare', class extends K.Base {
  static slotted = true;
  static hint = 'Drag the line across, or click a label.';
  static css = `
.cmp{position:relative;display:grid;overflow:hidden;border-radius:9px;touch-action:pan-y}
.cmp>.l{grid-area:1/1;min-width:0;background:var(--bg)}::slotted(*){display:block;width:100%;margin:0!important;max-width:none!important}
.hd{position:absolute;top:0;bottom:0;width:44px;margin-left:-22px;cursor:ew-resize;touch-action:none;display:grid;place-items:center}
.hd::before{content:"";position:absolute;top:0;bottom:0;left:21px;width:2.4px;margin-left:-2px;background:var(--ink);border:solid var(--bg);border-width:0 2px}
.hd i{width:30px;height:30px;border-radius:50%;background:var(--ink);border:2px solid var(--bg);position:relative;display:grid;place-items:center;color:var(--bg);font-size:13px;font-weight:800;line-height:1}
.hd:focus-visible{outline:none}.hd:focus-visible i{outline:3px solid var(--blue)}
.lb{display:flex;justify-content:space-between;margin-top:8px}`;
  init(d) { this.st.v = d.at ?? 50; }
  set(_, v) { this.st.v = v; this.emit({ at: v }); }
  move(_, x) { this.set(0, K.clamp((x / this.w) * 100, 0, 100)); }
  act(_, v) { this.set(0, +v); }
  view(d, w) {
    const v = this.a('v', this.st.v, this._drag ? 0 : K.MOVE), a = d.a || 'Before', b = d.b || 'After';
    return `<div class="cmp" style="max-width:${w}px" data-box><div class="l"><slot name="b"></slot></div><div class="l" style="clip-path:inset(0 ${K.r(100 - v)}% 0 0)"><slot name="a"></slot></div><div class="hd" style="left:${K.r(v)}%" data-drag="v" data-x="${(v / 100) * w}" data-y="0" data-v="${this.st.v}" data-step="2" data-min="0" data-max="100" tabindex="0" role="slider" aria-label="${K.esc(`Divider between ${a} and ${b}`)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(this.st.v)}"><i>↔</i></div></div><div class="lb" style="max-width:${w}px"><button class="pk" data-act="v" data-arg="100" aria-pressed="${v > 99}">${K.rich(a)}</button><button class="pk" data-act="v" data-arg="0" aria-pressed="${v < 1}">${K.rich(b)}</button></div>`;
  }
});
}
