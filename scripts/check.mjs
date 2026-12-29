// Checks every documented example, and that broken data is reported.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), cli = path.join(root, 'skills/inlay/inlay.mjs'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'inlay-'));
const run = (...a) => { try { return [0, execFileSync('node', [cli, ...a], { encoding: 'utf8', stdio: 'pipe' })]; } catch (e) { return [1, e.stderr]; } };
let bad = 0;
const ok = (n, c, x = '') => { if (!c) { bad++; console.log('FAIL', n, x); } };
const file = (s) => { const f = path.join(tmp, 'p.html'); fs.writeFileSync(f, s); return f; };
const refs = fs.readdirSync(path.join(root, 'skills/inlay/ref')).map((f) => fs.readFileSync(path.join(root, 'skills/inlay/ref', f), 'utf8'));
const all = refs.map((r) => r.match(/```html\n([\s\S]*?)\n```/)[1]).join('\n');
let f = file(`<!doctype html><html><head><title>x</title></head><body>${all}</body></html>`), r = run('inline', f);
ok('every example is valid', !r[0], r[1]);
const once = fs.readFileSync(f, 'utf8');
run('inline', f);
ok('inline twice gives the same file', once === fs.readFileSync(f, 'utf8'));
{ // each diagram gets every shared part it uses: all K.names in its script must be defined there
  const c = JSON.parse(fs.readFileSync('skills/inlay/dist/catalog.json', 'utf8')), rd = (f) => fs.readFileSync(f, 'utf8'), miss = [];
  for (const n of Object.keys(c)) {
    const src = ['core', ...(c[n].parts?.split(' ') || [])].map((p) => rd(`src/shared/${p}.js`)).join('\n') + rd(`src/${n}.js`), has = new Set([...src.matchAll(/K\.(\w+) =(?!=)/g)].map((m) => m[1]));
    for (const [, k] of src.matchAll(/\bK\.(\w+)/g)) if (k !== 'defs' && !has.has(k)) miss.push(`${n}: K.${k}`);
    for (const [re, k] of [[/data-(drag|track)=/, 'knob'], [/data-bind=/, 'slider'], [/this\.fit\(/, 'pre'], [/class="lit"/, 'trace']]) if (re.test(src) && !has.has(k)) miss.push(`${n}: ${k}`);
  }
  ok('each diagram gets the shared parts it uses', !miss.length, [...new Set(miss)].join(', '));
}
for (const [what, text, full] of [['plain text', 'Cost × 2 – “ok” → £5', 0], ['an accent', 'Café', 1], ['an escaped accent', 'Caf\\u00e9', 1], ['an accent as an entity', 'Caf&eacute;', 1]]) { const g = file(`<in-flow>{"nodes":{"a":"${text}","b":"B"},"edges":["a>b"]}</in-flow>`); run('inline', g); const t = fs.readFileSync(g, 'utf8'); ok(`${what} gets the ${full ? 'full' : 'small'} font`, t.includes(fs.readFileSync('skills/inlay/dist/font' + (full ? '-full' : '') + '.js', 'utf8').trim())); }
f = file('<p>x</p><in-text>{"text":"{a}","vars":{"a":{"value":1,"min":0,"max":2}}}</in-text>'); r = run('inline', f);
ok('a page without <head>', !r[0] && fs.readFileSync(f, 'utf8').includes('<p>x</p><style data-inlay>'), r[1]);
ok('only what is used', !/\.graph=|\.trace=|in-flow/.test(fs.readFileSync(f, 'utf8')));
ok('tags shown as code are ignored', run('check', file('<pre>&lt;in-x&gt;<in-nope></pre><!-- <in-flow> -->'))[1].includes('0 component'));
for (const [n, h, want] of [
  ['unknown tag', '<in-nope>{}</in-nope>', 'not a component'],
  ['broken JSON', '<in-bars>{"values":{"a":1,}}</in-bars>', 'cannot be read'],
  ['unknown node', '<in-flow>{"nodes":{"a":"A"},"edges":["a>b"]}</in-flow>', '"b" is used'],
  ['path without an edge', '<in-flow>{"nodes":{"a":"A","b":"B","c":"C"},"edges":["a>b"],"steps":[{"path":"a>c"}]}</in-flow>', 'not an edge'],
  ['raw <', '<in-code>{"code":"a<b","steps":[]}</in-code>', 'application/json'],
  ['bad expression', '<in-plot>{"x":{"min":0,"max":1},"lines":[{"label":"l","expr":"x*q"}]}</in-plot>', '"q"'],
  ['totals differ', '<in-units>{"views":{"a":{"x":3},"b":{"x":4}}}</in-units>', 'same total'],
  ['missing key', '<in-guess>{"min":1,"max":3}</in-guess>', '"answer" is missing'],
  ['unknown colour', '<in-bars>{"values":{"a":1},"colors":{"a":"teal"}}</in-bars>', 'not a colour'],
  ['unknown kind', '<in-flow>{"nodes":{"a":{"label":"A","kind":"databse"}},"edges":[]}</in-flow>', 'not a kind'],
  ['misspelt key', '<in-bars>{"tittle":"x","values":{"a":1}}</in-bars>', 'unknown key "tittle"'],
  ['misspelt key in a step', '<in-flow>{"nodes":{"a":"A"},"edges":[],"steps":[{"txt":"x"}]}</in-flow>', 'in step 1'],
  ['return without a call', '<in-stack>{"steps":[{"return":1}]}</in-stack>', 'no call is open'],
  ['reference to nothing', '<in-tables>{"tables":{"a":["b_id > b.id"]}}</in-tables>', 'does not exist'],
  ['unknown class', '<in-classes>{"classes":{"A":[]},"links":["A>B: extends"]}</in-classes>', '"B" is used'],
  ['class in no package', '<in-packages>{"packages":{"p":{"m":["A"]}},"classes":{"A":[],"B":[]},"links":[]}</in-packages>', '"B" is not in any package'],
  ['class in two packages', '<in-packages>{"packages":{"p":{"m":["A"]},"q":["A"]},"classes":{"A":[]},"links":[]}</in-packages>', 'is in both'],
  ['package of an unknown class', '<in-packages>{"packages":{"p":["Z"]},"classes":{"A":[]},"links":[]}</in-packages>', 'not in "classes"'],
  ['use of an unknown symbol', '<in-modules>{"packages":{"p":{"m":["f(a: number)"],"n":[]}},"uses":["p/n > p/m.g"]}</in-modules>', 'does not export'],
  ['too many arguments', '<in-modules>{"packages":{"p":{"m":["f(a: number)"],"n":[]}},"uses":["p/n > p/m.f: 1, 2"]}</in-modules>', 'more arguments than f takes'],
  ['use in an unknown module', '<in-modules>{"packages":{"p":{"m":["f(a: number)"],"n":[]}},"uses":["p/z.go > p/m.f: 1"]}</in-modules>', 'not in a module'],
  ['step before it is drawn', '<in-modules>{"packages":{"p":{"m":["f()"],"n":["g()"]}},"uses":["p/n.g > p/m.f"],"start":["p/m.f"],"steps":[{"on":"p/n.g"}]}</in-modules>'.replace('p/n.g > p/m.f', 'p/m.f > p/m.f'), 'not drawn yet'],
  ['package without modules', '<in-modules>{"packages":{"p":["f"]},"uses":[]}</in-modules>', 'must be {"module"'],
  ['branch from nowhere', '<in-branches>{"steps":["main: a","dev: b"]}</in-branches>', '"dev" is new'],
  ['merge of an unknown branch', '<in-branches>{"steps":["main: a","dev>main: b"]}</in-branches>', 'no commits yet'],
  ['reference to no object', '<in-refs>{"steps":[{"vars":{"a":"@x"}}]}</in-refs>', 'no object "x"'],
  ['queue that is not a list', '<in-loop>{"steps":[{"stack":"main"}]}</in-loop>', 'must be a list'],
  ['grid without an end', '<in-search>{"grid":["S.."]}</in-search>', 'exactly one E'],
  ['thread value that is not set', '<in-threads>{"shared":{"n":0},"threads":{"A":["n = x"],"B":["n = 1"]}}</in-threads>', 'no value yet'],
  ['memo of nothing', '<in-renders>{"tree":{"App":["A"]},"memo":["B"]}</in-renders>', 'not a component'],
  ['line past the end', '<in-diff>{"before":["a"],"after":["b"],"steps":[{"new":"4","text":"x"}]}</in-diff>', 'points at line 4'],
  ['answer that leads nowhere', '<in-decide>{"ask":{"a":{"q":"Q?","to":{"Yes":"b","No":"c"}}},"ends":{"b":"B"}}</in-decide>', 'leads to "c"'],
  ['unknown lane', '<in-lanes>{"lanes":["A","B"],"steps":["C: x"]}</in-lanes>', 'not in "lanes"'],
  ['one lane, two steps at once', '<in-lanes>{"lanes":["A","B"],"steps":["A: x","+A: y"]}</in-lanes>', 'at the same time'],
  ['part that is not in the text', '<in-anatomy>{"text":"ls -l","parts":[["-a","All"]]}</in-anatomy>', 'not in the text'],
  ['task that waits for nothing', '<in-plan>{"tasks":[["a",2,"b"]]}</in-plan>', 'not listed above'],
  ['date that is not a date', '<in-plan>{"start":"1 March","tasks":[["a",2]]}</in-plan>', 'must be a date'],
  ['item off the scale', '<in-quadrant>{"x":["l","h"],"y":["l","h"],"corners":["a","b","c","d"],"items":{"i":[120,5]}}</in-quadrant>', 'from 0 to 100'],
  ['row with a missing value', '<in-matrix>{"options":["A","B"],"rows":{"r":[true]}}</in-matrix>', 'needs 2 values'],
  ['waterfall without a start', '<in-waterfall>{"bars":[["a"]]}</in-waterfall>', 'starting amount'],
  ['loop in a sankey', '<in-sankey>{"flows":["a>b: 1","b>a: 1"]}</in-sankey>', 'loop'],
]) { r = run('check', file(h)); ok(n, r[0] && r[1].includes(want), r[1]); }
for (const x of refs) ok('short reference: ' + x.slice(0, 12), x.length < 2600, x.length);
fs.rmSync(tmp, { recursive: true });
console.log(bad ? `${bad} failed` : 'All checks passed');
process.exit(bad ? 1 : 0);
