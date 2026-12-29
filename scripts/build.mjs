import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { transform } from 'esbuild';
import subsetFont from 'subset-font';

const root = path.resolve(import.meta.dirname, '..'), P = (...a) => path.join(root, ...a), S = (...a) => P('skills/inlay', ...a);
const rd = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

// The optional parts of the shared code, in the order they load
export const PARTS = ['expr', 'edge', 'data', 'lines', 'drag', 'slider', 'trace', 'card', 'graph', 'uml', 'regions'];
// Returns a function that lists the parts some code needs: the ones whose K.names or markup it uses, and what those need in turn
export function parts() {
  const src = Object.fromEntries(PARTS.map((p) => [p, rd(P('src/shared', p + '.js'))])), extra = { drag: '|data-(drag|track)=', slider: '|data-bind=', lines: '|this\\.fit\\(' };
  const re = Object.fromEntries(PARTS.map((p) => [p, new RegExp(`\\bK\\.(${[...src[p].matchAll(/^(?:const \w+ = )?\(?K\.(\w+) =/gm)].map((m) => m[1]).join('|')})\\b${extra[p] || ''}`)]));
  const go = (code, seen = new Set()) => { for (const p of PARTS) if (!seen.has(p) && re[p].test(code)) { seen.add(p); go(src[p], seen); } return seen; };
  return (code) => { const s = go(code); return PARTS.filter((p) => s.has(p)); };
}

async function build() {
  for (const d of ['dist', 'ref']) fs.rmSync(S(d), { recursive: true, force: true });
  for (const d of ['dist/shared', 'ref']) fs.mkdirSync(S(d), { recursive: true });
  const js = {};
  for (const f of [...fs.readdirSync(P('src/shared')).map((f) => 'shared/' + f), ...fs.readdirSync(P('src')).filter((f) => f.endsWith('.js'))]) {
    const src = rd(P('src', f)).replace(/(CSS \+?= |static css = )`([\s\S]*?)`/g, (_, a, c) => a + '`' + c.replace(/\s*\n\s*/g, '') + '`');
    const { code } = await transform(src, { minify: true, target: 'es2022' });
    if (/<\/script/i.test(code)) throw new Error(f + ' contains </script');
    js[f.slice(0, -3)] = code.trim();
    fs.writeFileSync(S('dist', f), code);
  }
  const need = parts();
  const docs = fs.readdirSync(P('docs')).filter((f) => f.endsWith('.md')).map((f) => {
    const [, head, body] = rd(P('docs', f)).split(/^---\n/m), name = f.slice(0, -3);
    const m = Object.fromEntries(head.trim().split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 2)]));
    const html = body.match(/```html\n([\s\S]*?)\n```/)[1], notes = body.slice(body.lastIndexOf('```') + 4).trim(), src = rd(P('src', name + '.js'));
    fs.writeFileSync(S('ref', f), `# in-${name}\nShows ${m.shows}.\n${body.trim()}\n`);
    return { name, ...m, html, notes, parts: need(src), slots: /slotted = true/.test(src), bytes: js[name].length, keys: [...new Set([...[...src.matchAll(/\b_?d\.([a-zA-Z]+)/g)].map((m) => m[1]), ...(src.match(/static need = \[([^\]]*)/)?.[1].match(/\w+/g) || []), ...(src.match(/static keys = '([^']*)/)?.[1].split(' ') || [])])].filter((k) => !['title', 'hint', 'note', 'steps'].includes(k)).sort() };
  }).sort((a, b) => a.order - b.order);
  if (docs.length !== Object.keys(js).filter((n) => !n.includes('/')).length) throw new Error('docs and components do not match');
  fs.writeFileSync(S('dist/catalog.json'), '{\n' + docs.map((d) => `"${d.name}":${JSON.stringify({ shows: d.shows, group: d.group, bytes: d.bytes, keys: d.keys.join(' '), ...(d.parts.length && { parts: d.parts.join(' ') }), ...(d.slots && { slots: 1 }) })}`).join(',\n') + '\n}\n');
  // the list in SKILL.md is generated, so it cannot drift
  const groups = [...new Set(docs.map((d) => d.group))], list = groups.map((g) => `**${g}**\n` + docs.filter((d) => d.group === g).map((d) => `- \`${d.name}\` ${d.shows}`).join('\n')).join('\n\n');
  fs.writeFileSync(S('SKILL.md'), rd(S('SKILL.md')).replace(/(<!-- list -->\n)[\s\S]*?(<!-- \/list -->)/, `$1${list}\n$2`));
  const all = ['core', ...PARTS].map((p) => js['shared/' + p]).concat(docs.map((d) => js[d.name])).join('\n'), gz = (s) => zlib.gzipSync(s).length;
  // Nunito, cut to the characters and font features in use. Weights stay as they are: dropping them saves 70 bytes and shifts bold text.
  const uni = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
  const small = uni(0x20, 0x7e) + JSON.parse(`"${rd(S('inlay.mjs')).match(/const SMALL = '(.+)'/)[1]}"`), nunito = fs.readFileSync(P('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'));
  const cut = async (text) => (await subsetFont(nunito, text, { targetFormat: 'woff2', keepFeatures: ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'liga', 'clig', 'calt', 'rlig', 'tnum', 'lnum'], noHinting: true })).toString('base64');
  // puts the typeface in a page once; without it the components fall back to the page's own font
  const face = (f, b) => fs.writeFileSync(S(`dist/${f}.js`), `if(typeof document!=="undefined"&&!document.inlayFont){document.inlayFont=new FontFace("Nunito","url(data:font/woff2;base64,${b})",{weight:"200 1000"});document.fonts.add(document.inlayFont);document.inlayFont.load()}\n`);
  const font = await cut(small + uni(0xa0, 0x17f) + uni(0x2bb, 0x329) + uni(0x2000, 0x2215)), little = await cut(small);
  face('font', little); face('font-full', font);
  const data = docs.map(({ name, group, title, shows, reader, after, html, notes, parts }) => ({ name, group, title, shows, reader, after, html, notes, kb: +(gz(['core', ...parts].map((p) => js['shared/' + p]).join('') + js[name]) / 1024).toFixed(0) }));
  const page = rd(P('site/template.html')).replace('/*FONT*/', () => `@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:200 1000;font-display:swap}`).replace('/*DATA*/', () => 'const DOCS=' + JSON.stringify(data).replace(/</g, '\\u003c') + `,SIZES=${JSON.stringify({ all: Math.round(all.length / 1024), gz: Math.round(gz(all) / 1024) })}`).replace('/*INLAY*/', () => all);
  fs.writeFileSync(P('site/index.html'), page);
  console.log(`${docs.length} components. Core ${(js['shared/core'].length / 1024).toFixed(1)} KB, everything ${(all.length / 1024).toFixed(1)} KB (${(gz(all) / 1024).toFixed(1)} KB gzipped). Font ${(little.length / 1024).toFixed(0)} KB, or ${(font.length / 1024).toFixed(0)} KB with accents. Gallery ${(page.length / 1024).toFixed(0)} KB.`);
}

await build();
if (process.argv.includes('--serve')) {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  http.createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    try {
      if (p === '/') { await build(); p = '/site/index.html'; }
      const f = path.join(root, p);
      if (!f.startsWith(root + path.sep)) throw 0;
      const body = fs.readFileSync(f);
      r.writeHead(200, { 'content-type': (T[path.extname(f)] || 'text/plain') + ';charset=utf-8', 'cache-control': 'no-store' });
      r.end(body);
    } catch (e) { r.writeHead(404); r.end(String(e?.message || 'Not found')); }
  }).listen(5240, '127.0.0.1', () => console.log('http://localhost:5240'));
}
