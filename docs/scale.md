---
order: 18
group: Amounts
title: Scale
shows: sizes that differ by thousands or millions of times
reader: Zooms out through powers of ten; bars stay true to scale
after: Powers of Ten
---
```html
<in-scale>
{"title":"How far away is it?","unit":"km",
 "items":[["Space station",420],["Moon",384400],["Mars, at its closest",54600000],["Sun",149600000],["Neptune",4350000000],["Nearest star",40200000000000]],
 "note":"Average distances from Earth, except Mars. The space station's is its height above the ground."}
</in-scale>
```
- Items are `["name", number, "colour"]`, in any order. All numbers in the same unit.
