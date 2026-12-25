// Formulas such as "a * x^2 + sin(x)". A parser, so nothing is ever evaluated as code.
if (!InlayKit.expr) {
const K = InlayKit;
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, pow: Math.pow, sign: Math.sign, if: (c, a, b) => (c ? a : b) };
const CONST = { pi: Math.PI, e: Math.E };
K.expr = (src) => {
  const tk = String(src).match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-zA-Z_]\w*|<=|>=|==|!=|[-+*/^%(),<>]|\S/g) || [];
  const used = new Set();
  let i = 0;
  const bad = (m) => { throw new Error(`${m} in "${src}"`); };
  const LV = [['<', '>', '<=', '>=', '==', '!='], ['+', '-'], ['*', '/', '%']];
  const OP = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b, '^': (a, b) => a ** b, '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) };
  const bin = (l) => {
    if (l === LV.length) return unary();
    let a = bin(l + 1);
    while (LV[l].includes(tk[i])) { const f = OP[tk[i++]], x = a, y = bin(l + 1); a = (v) => f(x(v), y(v)); }
    return a;
  };
  const unary = () => {
    if (tk[i] === '-') { i++; const x = unary(); return (v) => -x(v); }
    const b = atom();
    if (tk[i] === '^') { i++; const p = unary(); return (v) => b(v) ** p(v); }
    return b;
  };
  const atom = () => {
    const t = tk[i++];
    if (t === undefined) bad('Unexpected end');
    if (/^[\d.]/.test(t)) return () => +t;
    if (t === '(') { const x = bin(0); if (tk[i++] !== ')') bad('Missing )'); return x; }
    if (!/^[a-zA-Z_]/.test(t)) bad(`Unexpected ${t}`);
    if (tk[i] === '(') {
      const f = Object.hasOwn(FN, t) ? FN[t] : bad(`Unknown function ${t}`), args = [];
      i++;
      do args.push(bin(0)); while (tk[i++] === ',');
      if (tk[i - 1] !== ')') bad('Missing )');
      return (v) => f(...args.map((a) => a(v)));
    }
    used.add(t);
    return (v) => (Object.hasOwn(v, t) ? +v[t] : Object.hasOwn(CONST, t) ? CONST[t] : NaN);
  };
  const f = bin(0);
  if (i < tk.length) bad(`Unexpected ${tk[i]}`);
  f.vars = [...used].filter((u) => !Object.hasOwn(CONST, u));
  return f;
};
}
