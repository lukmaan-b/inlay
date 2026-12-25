---
order: 26
group: In the words
title: Live text
shows: a calculation inside a sentence
reader: Drags the numbers in the sentence; the rest of it recalculates
after: Bret Victor, Tangle
---
```html
<in-text>
{"title":"What does your car journey cost?",
 "text":"You drive {miles} a week in a car that does {mpg} a gallon. That is {=miles*52/mpg|gallons|0} a year. At {price} a litre, you pay {=miles*52/mpg*4.546*price|£|0}. {?miles*52/mpg*4.546*price > 1500: That is more than £125 a month. | That is less than £125 a month.}",
 "vars":{"miles":{"value":120,"min":10,"max":500,"step":10,"unit":"miles"},"mpg":{"value":40,"min":15,"max":80,"unit":"miles"},"price":{"value":1.4,"min":1,"max":2.2,"step":0.05,"unit":"£"}},
 "note":"Imperial gallons, 4.546 litres each."}
</in-text>
```
- `{name}` is a number to drag. `{=expr|unit|decimals}` is a result. `{?test: then | otherwise}` switches wording.
