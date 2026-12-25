---
order: 27
group: In the words
title: Formula
shows: what each symbol does in an equation
reader: Moves each value and sees the result; symbols keep one colour
after: Colourised maths, Tangle
---
```html
<in-formula>
{"title":"Why speed matters more than weight in a crash","unit":"kJ",
 "terms":["E","=",{"over":["1"],"under":["2"]},"m","v",{"sup":["2"]}],
 "vars":{"m":{"label":"mass","value":1200,"min":600,"max":2400,"step":50,"unit":"kg"},"v":{"label":"speed","value":14,"min":2,"max":40,"step":1,"unit":"m/s"}},
 "solve":{"E":"0.5*m*v^2/1000"},
 "note":"14 m/s is about 50 km/h. Doubling the speed takes four times the energy to stop."}
</in-formula>
```
- `terms`: strings, or `{"over":[…],"under":[…]}`, `{"sup":[…]}`, `{"root":[…]}`. A string that matches a var is coloured.
- `solve` names the result and how to work it out. `"g":9.81` in `vars` is a constant without a slider.
