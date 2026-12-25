---
order: 14
group: Amounts
title: Grid
shows: one number for every pair of things
reader: Points at a cell to read it; a slider keeps only the higher values
after: NYT heat maps
---
```html
<in-heat>
{"title":"What £1,000 grows to","unit":"£",
 "rows":["2% a year","4% a year","6% a year","8% a year"],
 "cols":["5 years","10 years","20 years","30 years","40 years"],
 "values":[[1104,1219,1486,1811,2208],[1217,1480,2191,3243,4801],[1338,1791,3207,5743,10286],[1469,2159,4661,10063,21725]],
 "note":"Interest added once a year and left in."}
</in-heat>
```
- `values` has one list per row. Use `null` for a gap.
