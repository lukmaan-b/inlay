{
const K = InlayKit, HUES = ['green', 'orange', 'purple', 'gray', 'red'];
K.def('matrix', class extends K.Base {
  static need = ['options', 'rows'];
  static check(d) {
    if (!Array.isArray(d.options) || d.options.length < 2 || d.options.length > 5) return '"options" must be a list of two to five names.';
    for (const [k, v] of Object.entries(d.rows)) if (!Array.isArray(v) || v.length !== d.options.length) return `"${k}" needs ${d.options.length} values, one for each option.`;
    for (const k of Object.keys(d.about || {})) if (!(k in d.rows)) return `"${k}" in "about" is not a row.`;
  }
  static hint = 'Choose which to compare. Rows where they differ stand out.';
  static css = `
.sc{overflow-x:auto;margin-top:12px}table{border-collapse:separate;border-spacing:0 3px;width:100%}
th,td{width:var(--w);padding:8px 8px;text-align:center;font-size:14px;font-weight:700}
th{font-weight:800}tbody th{width:auto;text-align:left;font-weight:700;min-width:104px;border-radius:9px 0 0 9px}
thead th{border-radius:9px;background:var(--c);background-clip:padding-box;border:0 solid transparent;border-width:0 2px}
tbody tr>*{background:var(--panel)}tbody td:last-child{border-radius:0 9px 9px 0}
.eq>*{color:var(--dim);font-weight:600;background:none}.eq b,.eq i{opacity:.55}
em{display:block;font-style:normal;font-size:13px;font-weight:600;color:var(--dim)}
td b,td i{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:4px;font-style:normal;font-size:13px;color:var(--bg);background:var(--green)}td i{color:var(--ink);background:var(--box)}`;
  init(d) { this.st = { on: d.options.map(() => true), diff: false }; }
  act(n, i) {
    const s = this.st;
    if (n === 'diff') s.diff = !s.diff; else if (!s.on[i] || s.on.filter(Boolean).length > 2) s.on[i] = !s.on[i];
    this.emit({ options: this._d.options.filter((_, j) => s.on[j]), differences: s.diff });
  }
  view(d) {
    const { on, diff } = this.st, C = d.options.map((_, i) => i).filter((i) => on[i]), R = Object.entries(d.rows).map(([k, v]) => [k, v, C.some((i) => v[i] !== v[C[0]])]), n = R.filter((r) => r[2]).length, last = C.length === 2;
    const cell = (v) => (v === true ? '<b role="img" aria-label="Yes">✓</b>' : v === false ? '<i role="img" aria-label="No">–</i>' : K.rich(v));
    const pick = d.options.length > 2 ? d.options.map((o, i) => `<button class="pk" data-act="opt" data-arg="${i}" aria-pressed="${on[i]}"${on[i] && last ? ' aria-disabled="true"' : ''}>${K.rich(o)}</button>`).join('') : '';
    return (pick && `<div class="row">${pick}</div>`) + `<div class="sc" tabindex="0"><table style="--w:${K.r(62 / C.length)}%"><thead><tr><td style="width:auto;background:none"></td>${C.map((i) => `<th scope="col" style="--c:${K.tint(HUES[i], 45)}">${K.rich(d.options[i])}</th>`).join('')}</tr></thead><tbody>${R.filter((r) => r[2] || !diff).map(([k, v, x]) => `<tr key="${K.esc(k)}" class="${x ? '' : 'eq'}"><th scope="row">${K.rich(k)}${d.about?.[k] ? `<em>${K.rich(d.about[k])}</em>` : ''}</th>${C.map((i) => `<td>${cell(v[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="row" style="margin-top:12px"><button data-act="diff" aria-pressed="${diff}">${diff ? 'Show every row' : 'Show only differences'}</button><span aria-live="polite">They differ in <b>${n}</b> of ${R.length} rows.</span></div>`;
  }
});
}
