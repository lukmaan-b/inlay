---
order: 11.24
group: Code
title: Threads
shows: how the order that threads run in changes the result
reader: Picks an order, or runs one line at a time from either thread
after: Deadlock Empire
---
```html
<in-threads>
{"title":"Two threads add 1 to the same count",
 "shared":{"count":0},
 "threads":{
  "Thread A":["x = count","x = x + 1","count = x"],
  "Thread B":["y = count","y = y + 1","count = y"]},
 "orders":{"Mixed together":"121212","One after the other":"111222"},
 "goal":{"count":2}}
</in-threads>
```
- A line is `name = expression`, `lock m` or `unlock m`. Names in `shared` are seen by every thread, and all others belong to one thread. Values are numbers.
- `orders` give digits: 1 is the first thread, 2 the second. The first order is shown at the start. A thread that asks for a lock already taken is shown waiting.
- `goal` is optional and says what the shared values should end at. Use two or three threads.
