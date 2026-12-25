---
order: 8.6
group: Order
title: Lanes
shows: a process, and who does each step
reader: Steps through the work as it changes hands; clicks a name to see only their part
after: Swimlane charts
---
```html
<in-lanes>
{"title":"Getting an expense paid back",
 "lanes":["Employee","Manager","Finance"],
 "steps":["Employee: Sends the receipt | Within 30 days of paying.",
  "Manager: Checks the cost | Was it needed, and is the amount right?",
  "Finance: Checks the receipt | The date, the tax and the total.",
  "Finance: Sends the payment | Every Friday.",
  "+Manager: Sees it in the budget | Updated at the same time.",
  "Employee: Gets the money | Usually by Tuesday."]}
</in-lanes>
```
- Each step is `"Lane: what they do | explanation"`. The explanation is optional.
- `+` at the start means at the same time as the step before it, in another lane.
- Two to five lanes. Keep step names short: three to five words.
