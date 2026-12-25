// Dragging, with the arrow keys as well.
if (!InlayKit.knob) {
const K = InlayKit;
const { esc, plain, clamp, r: r1 } = K;
// Everything that can be dragged looks like this: solid ink.
K.knob = (n, x, y, o) =>
  `<g class="knob" data-drag="${n}" data-arg="${esc(o.arg ?? '')}" data-x="${r1(x)}" data-y="${r1(y)}" data-v="${o.v}" data-step="${o.step}" data-min="${o.min}" data-max="${o.max}" tabindex="0" role="slider" aria-label="${esc(plain(o.label))}" aria-valuemin="${o.min}" aria-valuemax="${o.max}" aria-valuenow="${r1(o.v)}" aria-valuetext="${esc(o.text ?? K.num(o.v))}"><circle cx="${r1(x)}" cy="${r1(y)}" r="22" fill="transparent"/><circle class="ring" cx="${r1(x)}" cy="${r1(y)}" r="13"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${o.r || 8}" style="fill:var(--ink);stroke:var(--bg)" stroke-width="2"/></g>`;
K.events.push((el, s, near) => {
  s.addEventListener('keydown', (e) => {
    const k = near(e, '[data-drag]');
    if (k?.dataset.step) {
      const D = k.dataset, st = +D.step * (e.shiftKey || /Page/.test(e.key) ? 5 : 1);
      const to = { ArrowRight: +D.v + st, ArrowUp: +D.v + st, PageUp: +D.v + st, ArrowLeft: +D.v - st, ArrowDown: +D.v - st, PageDown: +D.v - st, Home: +D.min, End: +D.max }[e.key];
      if (to == null) return;
      e.preventDefault();
      el.set(D.drag, clamp(+to.toFixed(10), +D.min, +D.max), D.arg);
      return el.redraw();
    }
  });
  // Dragging. `move` gets coordinates in the drawing's own units, with the grab offset kept.
  const at = (e, box) => { const r = box.getBoundingClientRect(), vb = box.viewBox?.baseVal, k = vb ? vb.width / r.width : box.offsetWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  s.addEventListener('pointerdown', (e) => {
    const k = near(e, '[data-drag]'), t = !k && near(e, '[data-track]');
    if (e.button || (!k && !t)) return;
    el.stop();
    const n = k || t, box = n.closest('svg') || n.closest('[data-box]') || n, [x, y] = at(e, box), D = n.dataset;
    el._drag = { id: e.pointerId, box, n: D.drag || D.track, arg: D.arg, ox: k && D.x ? +D.x - x : 0, oy: k && D.y ? +D.y - y : 0, touch: t && e.pointerType === 'touch', x, y };
    el.$.classList.add('drag');
    if (!el._drag.touch) { try { el.$.setPointerCapture(e.pointerId); } catch {} }
    if (k) (k.focus({ preventScroll: true, focusVisible: false }), e.preventDefault());
    if (t) { el.move(D.track, x, y, D.arg, 'start'); el.redraw(); }
  });
  s.addEventListener('pointermove', (e) => {
    const g = el._drag;
    if (!g || g.id !== e.pointerId) return;
    const [x, y] = at(e, g.box);
    if (Math.hypot(x - g.x, y - g.y) > 4) g.moved = 1;
    el.move(g.n, x + g.ox, y + g.oy, g.arg, 'move');
    el.redraw();
  });
  for (const ev of ['pointerup', 'pointercancel'])
    s.addEventListener(ev, (e) => { const g = el._drag; if (g?.id === e.pointerId) { el._drag = null; el.$.classList.remove('drag'); const [x, y] = at(e, g.box); el.drop?.(g.n, x + g.ox, y + g.oy, g.arg, g.moved); el.redraw(); } });
});
K.CSS += `
.knob{cursor:grab;touch-action:none}.knob:active{cursor:grabbing}.knob:focus-visible{outline:none}
.ring{fill:none;stroke:none}.knob:hover .ring,.drag .knob .ring{stroke:var(--rest);stroke-width:3}.knob:focus-visible .ring{stroke:var(--blue);stroke-width:2.5}
.track{cursor:pointer;touch-action:pan-y}
`;
}
