---
order: 19.5
group: Amounts
title: Quadrant
shows: items placed on two scales at once, such as effort and value
reader: Drags items to where they think they belong
after: Priority charts
---
```html
<in-quadrant>
{"title":"What should the team do next?",
 "x":["Little work","A lot of work"],"y":["Helps few people","Helps many people"],
 "corners":["Do first","Plan it","If there is time","Leave it"],
 "items":{"Fix the login error":[14,86],"Faster search":[68,78],"New logo":[62,20],"Dark mode":[36,58],"Rename a button":[10,28],"Move to a new database":[90,40]},
 "note":"Example positions."}
</in-quadrant>
```
- `x` and `y` name the low and the high end. `corners` go top left, top right, bottom left, bottom right.
- Each item is `[x, y]`, from 0 to 100. Up to about ten items stay readable.
- `colors` can set the colour of a corner: `{"Do first":"green"}`.
