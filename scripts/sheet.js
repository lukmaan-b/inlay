// Used while working on the look: puts chosen components side by side. In the gallery's console:
// (0, eval)(await (await fetch('/scripts/sheet.js')).text()); sheet(['flow','states'], { w: 560, dark: 1 })
window.sheet = async (names, { w = 560, cols = 2, dark = 0, prep } = {}) => {
  document.getElementById('sheet')?.remove();
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const o = document.createElement('div');
  o.id = 'sheet';
  o.style.cssText = `position:fixed;inset:0;z-index:99;overflow:auto;background:var(--bg);display:grid;grid-template-columns:repeat(${cols},${w}px);gap:24px 32px;padding:16px;align-content:start`;
  for (const n of names) { const d = document.createElement('div'); d.innerHTML = DOCS.find((x) => x.name === n).html; for (const c of d.children) c.style.margin = 0; o.append(d); }
  document.body.append(o);
  await new Promise((r) => setTimeout(r, 700));
  const E = Object.fromEntries(names.map((n) => [n, o.querySelector('in-' + n)]));
  await prep?.(E);
  await new Promise((r) => setTimeout(r, 100));
  return Object.entries(E).filter(([, e]) => e._err).map(([n, e]) => n + ': ' + e._err).join('\n') || 'ok';
};
// Finishes every running movement, for tabs that get few animation frames.
window.settle = async (E) => { await new Promise((r) => setTimeout(r, 200)); const now = performance.now.bind(performance); for (const e of Object.values(E)) { e._draw(); performance.now = () => now() + 9e3; e._draw(); delete performance.now; } };
