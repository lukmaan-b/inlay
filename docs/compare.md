---
order: 23
group: Looking
title: Compare
shows: two versions of the same picture
reader: Drags a line across to uncover one or the other
after: News before-and-after sliders
---
```html
<in-compare>
 <script type="application/json">{"title":"The same four numbers, twice","a":"Axis from 90","b":"Axis from 0","note":"Example sales of 95, 96, 98 and 99."}</script>
 <svg slot="a" viewBox="0 0 400 180"><g fill="#d9822b"><rect x="60" y="90" width="50" height="75"/><rect x="140" y="75" width="50" height="90"/><rect x="220" y="45" width="50" height="120"/><rect x="300" y="30" width="50" height="135"/></g><path d="M40 165h330" stroke="currentColor"/><g font-size="13" fill="currentColor"><text x="12" y="169">90</text><text x="6" y="20">100</text></g></svg>
 <svg slot="b" viewBox="0 0 400 180"><g fill="#2b62c9"><rect x="60" y="22" width="50" height="143"/><rect x="140" y="21" width="50" height="144"/><rect x="220" y="18" width="50" height="147"/><rect x="300" y="16" width="50" height="149"/></g><path d="M40 165h330" stroke="currentColor"/><g font-size="13" fill="currentColor"><text x="22" y="169">0</text><text x="6" y="20">100</text></g></svg>
</in-compare>
```
- `slot="a"` and `slot="b"` take any image, svg or element of the same size. Labels go in `a` and `b`.
