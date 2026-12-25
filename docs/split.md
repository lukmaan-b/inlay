---
order: 17
group: Amounts
title: Split
shows: dividing a fixed total, and what each division leads to
reader: Drags dividers between parts; results update
after: Draggable dividers between panes
---
```html
<in-split>
{"title":"Where do your 24 hours go?","total":24,"unit":"h","step":0.25,
 "parts":{"Sleep":8,"Work":8.5,"Screens":4,"Everything else":3.5},
 "results":[{"label":"Asleep each year","expr":"sleep*365/24","unit":"days"},{"label":"On screens by age 80, starting at 15","expr":"screens/24*65","unit":"years"}],
 "note":"Starting values are an example. Move them to match your day."}
</in-split>
```
- `parts` must add up to `total`. For a colour write `"Sleep":[8,"blue"]`.
- `results` is optional. In `expr`, a part is its label in lower case with `_` for spaces: `everything_else`.
