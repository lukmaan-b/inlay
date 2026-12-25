{
const K = InlayKit;
// The longest list of lines both versions share decides what counts as removed and added
const diff = (a, b) => {
  const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0)), out = [];
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) out.push({ s: a[i], old: ++i, new: ++j });
    else if (i < a.length && (j >= b.length || L[i + 1][j] >= L[i][j + 1])) out.push({ s: a[i], old: ++i });
    else out.push({ s: b[j], new: ++j });
  }
  // within a changed block, pair removed and added lines that are mostly alike, to mark the part that differs
  for (let k = 0; k < out.length; ) {
    let m = k; while (m < out.length && !(out[m].old && out[m].new)) m++;
    const block = out.slice(k, m), del = block.filter((r) => r.old), add = block.filter((r) => r.new);
    del.forEach((x, q) => { const y = add[q]; if (!y) return; const n = Math.min(x.s.length, y.s.length); let p = 0, e = 0; while (p < n && x.s[p] === y.s[p]) p++; while (e < n - p && x.s.at(-1 - e) === y.s.at(-1 - e)) e++; if (p - x.s.search(/\S|$/) + e > n * 0.35) { x.part = [p, x.s.length - e]; y.part = [p, y.s.length - e]; } });
    k = m + 1;
  }
  return out;
};
K.def('diff', class extends K.Base {
  static need = ['before', 'after'];
  static check(d) { for (const [i, s] of (d.steps || []).entries()) for (const [k, c] of [['old', 'before'], ['new', 'after']]) for (const l of K.span(s[k])) if (!(l >= 1 && l <= K.lines(d[c]).length)) return `Step ${i + 1} points at line ${l} of "${c}", which has ${K.lines(d[c]).length} lines (counting from 1).`; }
  static css = K.PRECSS + `
pre i{width:2.2em;padding-right:.6em}pre u{text-decoration:none;display:inline-block;width:1.5em;text-align:center;font-weight:800}
.add{background:color-mix(in srgb,var(--green) 20%,var(--bg))}.del{background:color-mix(in srgb,var(--red) 16%,var(--bg))}
.add q,.del q{quotes:none;border-radius:4px;font-weight:700}.add q{background:color-mix(in srgb,var(--green) 48%,var(--bg))}.del q{background:color-mix(in srgb,var(--red) 40%,var(--bg))}
.o{box-shadow:inset 3px 0 var(--ink),inset -3px 0 var(--ink)}.o.a{box-shadow:inset 3px 0 var(--ink),inset -3px 0 var(--ink),inset 0 3px var(--ink)}.o.z{box-shadow:inset 3px 0 var(--ink),inset -3px 0 var(--ink),inset 0 -3px var(--ink)}.o.a.z{box-shadow:inset 0 0 0 3px var(--ink)}`;
  init(d) { this.R = diff(K.lines(d.before), K.lines(d.after)); this.st.v = 'both'; }
  act(_, v) { this.st.v = v; }
  onstep() { this.st.v = 'both'; }
  view(d) {
    const v = this.st.v, st = d.steps?.[this.step], o = new Set(K.span(st?.old)), n = new Set(K.span(st?.new)), R = this.R.filter((r) => v === 'both' || r[v === 'before' ? 'old' : 'new']), hit = (r) => r && ((r.old && !r.new && o.has(r.old)) || (r.new && n.has(r.new)) || (r.old && r.new && o.has(r.old)));
    const del = this.R.filter((r) => !r.new).length, add = this.R.filter((r) => !r.old).length;
    return `<div class="row" style="margin-bottom:10px">${K.seg('v', [['before', 'Before'], ['both', 'Changes'], ['after', 'After']], v, 'Version')}<span>${del} removed, ${add} added</span></div><pre tabindex="0">${R.map((r, i) => {
      const k = v !== 'both' || (r.old && r.new) ? '' : r.old ? 'del' : 'add', [p, q] = (k && r.part) || [];
      return `<div class="${k}${v === 'both' && hit(r) ? ` o${hit(R[i - 1]) ? '' : ' a'}${hit(R[i + 1]) ? '' : ' z'}` : ''}">${v !== 'after' ? `<i>${r.old || ''}</i>` : ''}${v !== 'before' ? `<i>${r.new || ''}</i>` : ''}<u>${k === 'del' ? '−' : k ? '+' : ''}</u>${r.part && k && q > p ? `${K.esc(r.s.slice(0, p))}<q>${K.esc(r.s.slice(p, q))}</q>${K.esc(r.s.slice(q))}` : K.esc(r.s)}</div>`;
    }).join('')}</pre>`;
  }
});
}
