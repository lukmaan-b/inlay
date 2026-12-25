{
const K = InlayKit;
K.def('heat', class extends K.Base {
  static need = ['rows', 'cols', 'values'];
  static check(d) {
    if (d.values.length !== d.rows.length) return `"values" has ${d.values.length} rows but "rows" has ${d.rows.length} names.`;
    for (const [i, r] of d.values.entries()) if (r.length !== d.cols.length) return `Row "${d.rows[i]}" has ${r.length} values but there are ${d.cols.length} columns.`;
  }
  static hint = 'Point at a cell to read it. Move the slider to keep only the higher values.';
  init(d) { const v = d.values.flat().filter((x) => x != null); this.lo = Math.min(...v); this.hi = Math.max(...v); this.st.cut = this.lo; }
  set(_, v) { this.st.cut = v; }
  act(_, id) { this.st.sel = this.st.sel === id ? null : id; }
  view(d, w) {
    const R = d.rows, C = d.cols, u = d.unit || '', { lo, hi } = this, lw = Math.min(w * 0.3, Math.max(...R.map((r) => this.tw(r, 14, 700))) + 12), cw = Math.min(84, (w - lw) / C.length), ch = Math.max(26, Math.min(38, cw)), cur = this.hov ?? this.st.sel, [r0, c0] = cur ? cur.split(',').map(Number) : [-1, -1], cut = this.st.cut;
    const every = Math.ceil((Math.max(...C.map((c) => this.tw(c, 13, 700))) + 6) / cw), fits = (b) => Math.max(...d.values.flat().map((v) => this.tw(K.num(v ?? 0, b), 13, 600))) + 8 < cw, big = !fits(0), nums = !big || fits(1);
    // headings that are too wide go on two lines before any are left out
    const two = every > 1 ? C.map((c) => this.wrap(c, cw - 4, 13, 700)) : [], fit2 = two.length && two.every((l) => l.length < 3 && l.every((q) => this.tw(q, 13, 800) < cw - 2)), T = fit2 ? 38 : 22;
    let s = '';
    if (fit2) C.forEach((c, j) => (s += K.T(lw + (j + 0.5) * cw, 18, two[j], { a: 'middle', z: 13, lh: 15, w: j === c0 ? 800 : 600, c: j === c0 ? 'ink' : 'dim' })));
    else C.forEach((c, j) => { if (j === c0 || (j % every === 0 && Math.abs(j - c0) >= (c0 < 0 ? 0 : every))) s += K.T(lw + (j + 0.5) * cw, 10, c, { a: 'middle', z: 13, w: j === c0 ? 800 : 600, c: j === c0 ? 'ink' : 'dim' }); });
    R.forEach((r, i) => {
      const y = T + i * ch;
      s += K.T(lw - 8, y + ch / 2, this.wrap(r, lw - 8, 14, 700)[0], { a: 'end', w: i === r0 ? 800 : 600, c: i === r0 ? 'ink' : 'dim' });
      C.forEach((c, j) => {
        const v = d.values[i][j], p = v == null ? 0 : (v - lo) / (hi - lo || 1), on = v != null && v >= cut, id = `${i},${j}`, x = lw + j * cw;
        s += `<g data-hov="${id}" data-act="c" data-arg="${id}">${K.rect(x + 1, y + 1, cw - 2, ch - 2, on ? K.tint('blue', 8 + p * 88) : 'var(--panel)', { r: 4, s: id === cur ? 'var(--ink)' : '', sw: 4 })}${nums && v != null ? K.T(x + cw / 2, y + ch / 2, K.num(v, big), { a: 'middle', z: 13, w: 600, c: on ? (p > 0.5 ? 'bg' : 'ink') : 'dim' }) : ''}</g>`;
      });
    });
    const n = d.values.flat().filter((v) => v != null && v >= cut).length, tot = R.length * C.length, val = cur && d.values[r0]?.[c0], step = (hi - lo) / 40 || 1;
    return K.svg(lw + C.length * cw, T + 2 + R.length * ch, s, d.title || 'Grid') + `<div aria-live="polite" style="margin:10px 0 4px;min-height:1.5em">${cur ? `<b>${K.esc(R[r0])}, ${K.esc(C[c0])}</b>: ${val == null ? 'no value' : K.fmt(val, u)}` : `From ${K.fmt(lo, u)} (faint) to ${K.fmt(hi, u)} (strong)`}</div>` + K.slider('cut', { label: 'Keep values from', min: lo, max: hi, step, v: cut, text: `${K.fmt(+cut.toPrecision(3), u)} (${n} of ${tot})` });
  }
});
}
