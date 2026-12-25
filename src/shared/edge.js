// Edges written as text: "a>b: label", or "a~b" for a soft one.
if (!InlayKit.edge) {
const K = InlayKit;
K.edge = (s) => {
  if (typeof s === 'object') return s;
  const m = String(s).match(/^\s*([^>~:]+?)\s*(>|~>|~)\s*([^:]+?)\s*(?::\s*([\s\S]*))?$/);
  return m ? { a: m[1], b: m[3], soft: m[2] !== '>', label: m[4] || '' } : null;
};
// Problems with a list of edges against a set of known ids.
K.edgeErr = (list, ids, key) => {
  if (!Array.isArray(list)) return `"${key}" must be a list like ["a>b: label"]`;
  for (const s of list) {
    const e = K.edge(s);
    if (!e) return `Cannot read ${JSON.stringify(s)} in "${key}". Write "from>to: label"`;
    for (const n of [e.a, e.b]) if (!ids.includes(n)) return `"${n}" is used in "${key}" but not defined. Defined: ${ids.join(', ')}`;
  }
};
}
