---
order: 11.22
group: Code
title: Loop
shows: the JavaScript event loop, and why callbacks run in the order they do
reader: Steps through while calls move between the queues and the stack
after: Loupe, JS Visualizer 9000
---
```html
<in-loop>
{"title":"Why the timer prints last",
 "code":["console.log('A');","setTimeout(() => console.log('B'), 0);","Promise.resolve().then(() => console.log('C'));","console.log('D');"],
 "steps":[
  {"lines":"1","stack":["script"],"prints":"A","text":"The script runs from the top and prints A."},
  {"lines":"2","timers":["log B"],"text":"The timer callback goes in a queue. Even with 0 ms it has to wait."},
  {"lines":"3","promises":["log C"],"text":"The promise callback goes in its own queue."},
  {"lines":"4","prints":"D","text":"The script is still running, so D comes next."},
  {"stack":[],"text":"The script ends and the stack is empty."},
  {"lines":"3","stack":["log C"],"promises":[],"prints":"C","text":"Promises are taken before timers, so C prints."},
  {"stack":[],"text":"The stack is empty and no promises are left."},
  {"lines":"2","stack":["log B"],"timers":[],"prints":"B","text":"Only now does the timer callback run."}]}
</in-loop>
```
- `stack`, `promises` and `timers` are the full list after the step. Leave one out if it did not change.
- Use the same text for an item in a queue and on the stack, so that its move is shown. `prints` adds a line, or a list of lines, to the console.
