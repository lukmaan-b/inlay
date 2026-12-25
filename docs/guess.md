---
order: 21
group: Guessing
title: Guess
shows: one surprising number
reader: Places a guess on a line, then sees how far off it was
after: Brilliant, NYT quizzes
---
```html
<in-guess>
{"title":"When was the fax machine patented?","min":1800,"max":2000,"unit":"year","answer":1843,
 "text":"Alexander Bain patented it in Britain, 33 years before Bell's telephone patent of 1876."}
</in-guess>
```
- `"log":true` for ranges over many powers of ten. `step` and `start` are optional.
