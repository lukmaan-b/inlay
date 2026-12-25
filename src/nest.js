{
const K = InlayKit;
// the shared curve, for CSS
const CURVE = `linear(${Array.from({ length: 21 }, (_, i) => +K.ease(i / 20).toFixed(3))})`;
K.def('nest', class extends K.Base {
  static keys = 'text color';
  static need = ['label', 'kids'];
  static check(d) { const go = (n) => (!n.label ? 'Every box needs a "label".' : (n.kids || []).map((k) => (typeof k === 'string' ? null : go(k))).find(Boolean)); return go(d); }
  static hint = 'Click a box to go inside it. Use the path at the top to come back out.';
  static css = `
.cr{display:flex;flex-wrap:wrap;gap:4px;align-items:center;min-height:34px}.cr button{background:none;padding:4px 6px;text-decoration:underline;text-underline-offset:3px;min-height:30px}.cr b{padding:4px 6px}
.box{border-radius:9px;padding:16px;margin-top:6px;background:var(--panel)}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));gap:12px;margin-top:12px}
.k{border-radius:9px;padding:12px 14px;font-size:15px;font-weight:600;background:color-mix(in srgb,var(--c,var(--mix)) var(--p,44%),var(--bg));display:flex;flex-direction:column;align-items:flex-start;text-align:left}
.k[data-act]:hover:not(:disabled){--p:62%}
.k em{font-style:normal;display:block;font-size:13.5px;margin-top:2px}
.k u{text-decoration:none;display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.k u span{border-radius:4px;background:var(--bg);font-size:13px;padding:1px 7px}
.clip{overflow:hidden}`;
  init() { this.st.path = []; }
  act(n, a) {
    const p = this.st.path, box = this.$.querySelector('.box');
    if (n === 'in') { const k = this.$.querySelector(`.k[data-arg="${a}"]`), r = k.getBoundingClientRect(), b = box.getBoundingClientRect(); this.z = [r.left - b.left, r.top - b.top, r.width / b.width, r.height / b.height]; p.push(+a); }
    else { p.length = +a; this.z = [box.offsetWidth * -0.12, box.offsetHeight * -0.12, 1.24, 1.24]; }
    this.emit({ path: this.chain().map((x) => x.label) });
  }
  chain() { const o = [this._d]; for (const i of this.st.path) o.push(o.at(-1).kids[i]); return o; }
  after() {
    if (!this.z) return;
    const [x, y, a, b] = this.z;
    this.z = null;
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) this.$.querySelector('.box').animate([{ transform: `translate(${x}px,${y}px) scale(${a},${b})`, transformOrigin: '0 0', opacity: 1 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: K.MOVE, easing: CURVE });
  }
  view(d) {
    const ch = this.chain(), n = ch.at(-1), hue = (k, i) => K.col(k.color || K.NAMES[i % 5]), c = (k, i) => ` style="--c:${hue(k, i)}"`, in0 = this.st.path.at(-1);
    return `<div class="cr">${ch.map((x, i) => (i < ch.length - 1 ? `<button data-act="out" data-arg="${i}">${K.rich(x.label)}</button>›` : `<b>${K.rich(x.label)}</b>`)).join('')}</div><div class="clip"><div class="box"${in0 != null ? ` style="background:color-mix(in srgb,${hue(n, in0)} 14%,var(--bg))"` : ''}><div style="color:var(--dim)">${K.rich(n.text || '')}</div><div class="g">${(n.kids || []).map((k, i) => {
      if (typeof k === 'string') k = { label: k };
      const body = `<b>${K.rich(k.label)}</b>${k.text ? `<em>${K.rich(k.text)}</em>` : ''}${k.kids ? `<u>${k.kids.map((q) => `<span>${K.rich(q.label ?? q)}</span>`).join('')}</u>` : ''}`;
      return k.kids?.length ? `<button class="k" key="${this.st.path.join('.')}/${i}" data-act="in" data-arg="${i}"${c(k, i)}>${body}</button>` : `<div class="k" key="${this.st.path.join('.')}/${i}"${c(k, i)}>${body}</div>`;
    }).join('')}</div></div></div>`;
  }
});
}
