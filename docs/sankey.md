---
order: 6
group: Connections
title: Sankey
shows: where an amount comes from and where it ends up
reader: Points at a block or band to follow it through
after: NYT, energy flow charts
---
```html
<in-sankey>
{"title":"Where a month's pay goes","unit":"£",
 "flows":["Pay>Tax: 620","Pay>Take-home: 2480","Take-home>Housing: 1050","Take-home>Living: 880","Take-home>Savings: 550","Living>Food: 420","Living>Transport: 210","Living>Fun: 250"],
 "colors":{"Tax":"orange","Savings":"green"},
 "note":"Example figures."}
</in-sankey>
```
- Each flow is `from>to: amount`. What goes into a block should equal what leaves it.
- No loops. `colors` is optional; a band takes the colour of the block it leaves.
