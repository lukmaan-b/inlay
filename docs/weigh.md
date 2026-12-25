---
order: 19
group: Amounts
title: Weigh
shows: a choice between options with several criteria
reader: Sets how much each criterion matters; options re-rank
after: NYT rankings
---
```html
<in-weigh>
{"title":"London to Edinburgh: which way?",
 "criteria":{"Price":5,"Speed":5,"Comfort":3,"Low emissions":2},
 "options":{"Train":{"Price":4,"Speed":8,"Comfort":9,"Low emissions":9},"Plane":{"Price":6,"Speed":7,"Comfort":5,"Low emissions":1},"Coach":{"Price":9,"Speed":2,"Comfort":4,"Low emissions":10},"Car":{"Price":4,"Speed":4,"Comfort":7,"Low emissions":3}},
 "note":"Example scores out of 10. Higher is better."}
</in-weigh>
```
- `criteria` gives starting weights from 0 to 10, at most five. Each option needs a score for each; higher must mean better.
