# in-search
Shows how a search finds a route through a map or a network.
```html
<in-search>
{"title":"Three ways to look for the exit",
 "method":"breadth",
 "grid":["..........",
         ".S..#.....",
         "....#..#..",
         "....#..#E.",
         ".......#..",
         ".........."]}
</in-search>
```
- The steps are worked out, not written. `method` is `breadth`, `depth` or `shortest`, and the reader can switch.
- In `grid`, `.` is open, `#` is a wall, `S` the start and `E` the end. A digit is a square that costs that much to enter.
- For a network, replace `grid` with `"edges":["A-B: 4","B>C: 2"],"from":"A","to":"C"`. The number is the length, and `>` is one way.
