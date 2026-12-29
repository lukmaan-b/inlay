#!/usr/bin/env node
// Command line for the Inlay components. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const cat = JSON.parse(read('dist/catalog.json'));
const [cmd, ...rest] = process.argv.slice(2);
const o = rest.indexOf('-o'), out = o >= 0 ? rest[o + 1] : null;
const args = o >= 0 ? rest.toSpliced(o, 2) : rest;
const die = (m) => { console.error(m); process.exit(1); };
const names = (l) => l.map((n) => { n = n.replace(/^in-/, ''); return cat[n] ? n : die(`No component "${n}". Run: list`); });

// What font.js holds besides plain ASCII. The build reads this line. Pages with other letters, such as é, get font-full.js.
const SMALL = '\u00a0¢£¥€©®°±²³µ·¼½¾×÷–—‘’“”•…‹›↑↓−™';
const fontFor = (h) => {
  const s = h.replace(/\\u([0-9a-f]{4})/gi, (_, c) => String.fromCharCode(parseInt(c, 16))).replace(/&#(x?)([0-9a-f]+);/gi, (_, x, c) => { try { return String.fromCodePoint(parseInt(c, x ? 16 : 10)); } catch { return ''; } });
  // from the arrows on, neither file has the character; an accent can also hide in a named entity such as &eacute;
  const other = [...s].some((c) => c > '\x7f' && c < '\u2190' && !SMALL.includes(c));
  return other || /&[a-z]+(acute|grave|circ|uml|tilde|cedil|ring|slash|caron|lig);/i.test(s) ? 'font-full' : 'font';
};
// the optional parts of the shared code, in the order they load; the catalogue says which diagram needs which
const ORDER = ['expr', 'edge', 'data', 'lines', 'drag', 'slider', 'trace', 'card', 'graph', 'uml', 'regions'];
function bundle(list, font) {
  const p = [...(font ? [font] : []), 'shared/core', ...ORDER.filter((p) => list.some((n) => cat[n].parts?.split(' ').includes(p))).map((p) => 'shared/' + p), ...list];
  return p.map((n) => read(`dist/${n}.js`).trim()).join('\n');
}
// Blank out places where a tag is only being shown or is not markup, keeping positions.
const mask = (h) => h.replace(/<!--[\s\S]*?-->|<(pre|code|textarea|style|template)\b[\s\S]*?<\/\1>|<script\b(?![^>]*application\/json)[\s\S]*?<\/script>|```[\s\S]*?```|`[^`\n]*`(?=[^<]*(?:<(?!\/in-)|$))/g, (m) => m.replace(/[^\n]/g, ' '));
const used = (h) => [...new Set([...mask(h).matchAll(/<in-([a-z]+)/g)].map((m) => m[1]))];

function check(html, file) {
  const ctx = vm.createContext({ console });
  vm.runInContext(bundle(Object.keys(cat)), ctx);
  const m = mask(html), bad = [];
  let count = 0;
  for (const t of m.matchAll(/<in-([a-z]+)\b([^>]*)>/g)) {
    const n = t[1], line = m.slice(0, t.index).split('\n').length, err = (s) => bad.push(`${file}:${line} <in-${n}> ${s}`);
    count++;
    if (!cat[n]) { err('is not a component.'); continue; }
    const start = t.index + t[0].length, end = m.indexOf(`</in-${n}>`, start);
    if (end < 0) { err('is never closed.'); continue; }
    const body = html.slice(start, end), js = body.match(/^\s*<script[^>]*application\/json[^>]*>([\s\S]*?)<\/script>/), at = t[2].match(/\bdata='([^']*)'|\bdata="([^"]*)"/);
    let raw = js ? js[1] : at ? at[1] ?? at[2] : cat[n].slots ? '{}' : body;
    if (!js && !at && !cat[n].slots && /<[a-zA-Z/!?]/.test(raw)) { err('has "<" in its JSON. Put the JSON inside <script type="application/json">.'); continue; }
    if (!js) raw = raw.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    let d;
    try { d = JSON.parse(raw); } catch (e) { err('has JSON that cannot be read. ' + e.message); continue; }
    ctx.d = JSON.stringify(d);
    const e = vm.runInContext(`InlayKit.check(${JSON.stringify(n)},JSON.parse(d))`, ctx);
    if (e) { err(e); continue; }
    const odd = (o, ok, w) => { const k = Object.keys(o).find((k) => !ok.includes(k)); if (k) err(`has an unknown key "${k}"${w}. Known: ${ok.join(', ')}.`); };
    odd(d, ['title', 'hint', 'note', 'steps', ...cat[n].keys.split(' ')], '');
    for (const [i, s] of (d.steps || []).entries()) if (s && typeof s === 'object') odd(s, ['text', 'path', 'on', 'cells', 'mark', 'done', 'ptr', 'window', 'lines', 'vars', 'call', 'return', 'objects', 'stack', 'promises', 'timers', 'prints', 'old', 'new'], ` in step ${i + 1}`);
  }
  if (bad.length) die(bad.join('\n'));
  return count;
}

if (cmd === 'list') for (const [n, c] of Object.entries(cat)) console.log(`${n.padEnd(10)} ${c.shows}`);
else if (cmd === 'show') { if (!args.length) die('Usage: show <name…>'); for (const n of names(args)) console.log(read(`ref/${n}.md`).trim() + '\n'); }
else if (cmd === 'check') { if (!args.length) die('Usage: check <file…>'); for (const f of args) console.log(`${f}: ${check(fs.readFileSync(f, 'utf8'), f)} component(s), all valid`); }
else if (cmd === 'bundle') { const js = bundle(args.length ? names(args) : Object.keys(cat), 'font-full'); if (out) { fs.writeFileSync(out, js + '\n'); console.log(`${out}: ${(js.length / 1024).toFixed(1)} KB`); } else process.stdout.write(js + '\n'); }
else if (cmd === 'inline') {
  const f = args[0];
  if (!f) die('Usage: inline <page.html> [-o out.html]');
  let h = fs.readFileSync(f, 'utf8').replace(/<style data-inlay>[\s\S]*?<\/style><script data-inlay>[\s\S]*?<\/script>\n?/g, '');
  const n = check(h, f), l = used(h);
  if (!l.length) die(`${f}: no <in-…> tags found.`);
  const js = bundle(l, !/--in-font\s*:/.test(h) && fontFor(h)), tag = `<style data-inlay>${l.map((x) => `in-${x}:not(:defined)`).join()}{visibility:hidden}</style><script data-inlay>${js}</script>\n`;
  const m = mask(h), i = m.search(/<\/head>/i), j = i >= 0 ? i : m.search(/<in-[a-z]+/);
  h = h.slice(0, j) + tag + h.slice(j);
  fs.writeFileSync(out || f, h);
  console.log(`${out || f}: ${n} component(s), ${(js.length / 1024).toFixed(1)} KB of script added (${l.join(', ')})`);
} else console.log('Usage: node inlay.mjs list | show <name…> | check <file…> | inline <page.html> [-o out] | bundle [name…] [-o out.js]');
