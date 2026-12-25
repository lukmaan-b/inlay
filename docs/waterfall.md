---
order: 13.5
group: Amounts
title: Waterfall
shows: how a starting amount becomes a final one, change by change
reader: Steps through each addition and subtraction
after: Financial reports
---
```html
<in-waterfall>
{"title":"What is left of a £30 book?","unit":"£",
 "bars":[["Price in the shop",30],["Shop's share",-13.5],["Printing",-3.6],["Delivery",-2.4],["Left for the publisher"],["Author's share",-3],["Kept by the publisher"]],
 "note":"Example figures."}
</in-waterfall>
```
- Each bar is `["name", change, "text"]`. The first is the starting amount. A bar with no number shows the total so far.
- The sentence for each step is written for you, unless `text` is given. `colors` can set the colour of a bar by name.
