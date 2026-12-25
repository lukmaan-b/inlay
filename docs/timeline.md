---
order: 8
group: Order
title: Timeline
shows: things that overlap in time: eras, requests, projects
reader: Drags a line across to see what is going on at each moment
after: Bret Victor
---
```html
<in-timeline>
{"title":"Who could have met whom?","unit":"year","min":1640,"max":1800,"at":1700,
 "spans":[["Newton",1643,1727,"blue"],["Leibniz",1646,1716,"blue"],["Halley",1656,1742,"blue"],["Bach",1685,1750,"orange"],["Voltaire",1694,1778,"green"],["Euler",1707,1783,"blue"]],
 "note":"[blue|science and maths] [orange|music] [green|writing]"}
</in-timeline>
```
- Each span is `["name", start, end, "colour", "text"]`; colour and text are optional.
- `unit`: `"year"` for dates, otherwise a unit such as `"ms"`. `min`, `max` and `at` (where the line starts) are optional.
