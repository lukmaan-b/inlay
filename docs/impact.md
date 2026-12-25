---
order: 1
group: Connections
title: Impact
shows: what else stops when one part fails
reader: Switches parts off and sees what stops with them
after: PhET-style direct manipulation
---
```html
<in-impact>
{"title":"Which part stops the whole shop if it fails?",
 "nodes":{"web":"Website","app":"Mobile app","api":"Shop API","pay":"Payments","search":"Search","db1":{"label":"Database A","kind":"store"},"db2":{"label":"Database B","kind":"store"},"idx":{"label":"Search index","kind":"store"}},
 "edges":["web>api","app>api","api>db1","api>db2","api>pay","web~search","search>idx"],
 "any":{"api":["db1","db2"]}}
</in-impact>
```
- `a>b` means a needs b. `a~b` means a uses b but still works without it.
- `any`: the part keeps working while at least one of the listed parts does.
- `"down":["idx"]` starts with parts already off.
