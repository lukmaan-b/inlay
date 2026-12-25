---
order: 9
group: Order
title: Cells
shows: an algorithm at work on a list
reader: Steps through while pointers move and values are marked
after: growingSWE, Red Blob Games
---
```html
<in-cells>
{"title":"Finding 23 in a sorted list",
 "cells":[2,5,8,12,16,23,38,56,72,91],
 "steps":[
  {"window":[0,9],"ptr":{"low":0,"mid":4,"high":9},"mark":[4],"text":"Look at the middle: 16. That is less than 23, so 23 must be to the right."},
  {"window":[5,9],"ptr":{"low":5,"mid":7,"high":9},"mark":[7],"text":"Half the list is gone. The new middle is 56, which is too big."},
  {"window":[5,6],"ptr":{"low":5,"mid":5,"high":6},"done":[5],"text":"The middle is now 23. Three looks, instead of six from the left."}]}
</in-cells>
```
- Positions count from 0. `mark` is orange, `done` is green, `window` is a frame from one position to another, `ptr` names pointers.
- Give a step its own `cells` when values move or change; equal values slide to their new place.
