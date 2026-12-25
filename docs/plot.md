---
order: 16
group: Amounts
title: Plot
shows: how one amount depends on another
reader: Drags a dot to read values; sliders reshape the lines
after: Distill, Brilliant
---
```html
<in-plot>
{"title":"Interest on interest","x":{"min":0,"max":30,"label":"Years","step":1},"y":{"unit":"£","label":"Balance"},
 "lines":[{"label":"Compound","expr":"1000 * (1 + rate/100)^x"},{"label":"Simple","expr":"1000 * (1 + rate/100 * x)"}],
 "params":{"rate":{"label":"Interest rate","min":1,"max":10,"step":0.5,"value":5,"unit":"%"}}}
</in-plot>
```
- A line is an `expr` of `x` and the params, or `data`: `[[x,y],…]`. Functions: sin cos tan exp ln log log2 sqrt abs min max floor ceil round pow sign if(test,a,b).
- The y range is fixed to fit every slider position. Set `y.min` and `y.max` yourself if that is too wide.
