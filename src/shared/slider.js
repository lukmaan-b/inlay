// A slider with its label and value.
if (!InlayKit.slider) {
const K = InlayKit;
const { esc } = K;
K.slider = (n, o) =>
  `<label class="sl"><span>${K.rich(o.label)}</span><input type="range" data-bind="${n}" data-arg="${esc(o.arg ?? '')}" min="${o.min}" max="${o.max}" step="${o.step ?? 1}" value="${o.v}" aria-valuetext="${esc(o.text)}"><output>${esc(o.text)}</output></label>`;
K.events.push((el, s, near) => {
  s.addEventListener('input', (e) => { const b = near(e, '[data-bind]'); if (b) { el.set(b.dataset.bind, +b.value, b.dataset.arg); el.redraw(); } });
});
K.CSS += `
.sl{display:grid;grid-template-columns:minmax(90px,max-content) minmax(100px,320px) max-content;gap:4px 14px;align-items:center;font-size:14px;margin:4px 0}
.sl output{font-weight:700;min-width:4.5em}
.sls{margin-top:14px;display:grid;grid-template-columns:minmax(90px,max-content) minmax(100px,320px) max-content;column-gap:14px}.sls .sl{display:grid;grid-column:1/-1;grid-template-columns:subgrid}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;background:none;cursor:pointer;border-radius:4px}
input[type=range]::-webkit-slider-runnable-track{height:5px;background:var(--rest);border-radius:3px}
input[type=range]::-moz-range-track{height:5px;background:var(--rest);border-radius:3px}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--ink);border:2px solid var(--bg);margin-top:-6.5px;cursor:grab}
input[type=range]::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:var(--ink);border:2px solid var(--bg);cursor:grab}
`;
}
