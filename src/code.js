{
const K = InlayKit;
K.def('code', class extends K.Base {
  static need = ['code', 'steps'];
  static check(d) { return K.spanErr(d); }
  static hint = '';
  static css = `${K.PRECSS}
.c{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.c.v{grid-template-columns:minmax(0,1fr) minmax(150px,230px)}
table{align-self:start;border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top;font-weight:600;overflow-wrap:anywhere;background:none}th{color:var(--dim);width:40%}td{font-weight:700}
tr.ch td{background:color-mix(in srgb,var(--orange) 28%,var(--bg))}`;
  view(d, w) {
    const st = d.steps[this.step], names = [...new Set(d.steps.flatMap((s) => Object.keys(s.vars || {})))], val = {};
    d.steps.slice(0, this.step + 1).forEach((s) => Object.assign(val, s.vars));
    const show = (v) => (v === undefined ? '–' : typeof v === 'string' ? v : JSON.stringify(v));
    return `<div class="c${names.length && w > 560 ? ' v' : ''}">${K.pre(d.code, st?.lines)}${names.length ? `<table>${names.map((n) => `<tr class="${st.vars && n in st.vars ? 'ch' : ''}"><th class="mono">${K.esc(n)}</th><td class="mono">${K.esc(show(val[n]))}</td></tr>`).join('')}</table>` : ''}</div>`;
  }
  after() { const p = this.$.querySelector('pre'), o = p?.querySelector('.on'); if (o && p.scrollHeight > p.clientHeight + 4) p.scrollTop = o.offsetTop - p.clientHeight / 2; }
});
}
