---
order: 11.2
group: Code
title: Stack
shows: function calls opening and returning, each with its own values
reader: Steps through the calls and sees which ones are waiting
after: Python Tutor
---
```html
<in-stack>
{"title":"How factorial(3) works out 6",
 "code":["function factorial(n) {","  if (n === 1) return 1;","  const rest = factorial(n - 1);","  return n * rest;","}"],
 "steps":[
  {"call":"factorial(3)","vars":{"n":3},"lines":"1","text":"The first call starts with n = 3."},
  {"call":"factorial(2)","vars":{"n":2},"lines":"3","text":"It needs factorial(2), so it waits while that runs."},
  {"call":"factorial(1)","vars":{"n":1},"lines":"3","text":"That needs factorial(1). Three calls are open, each with its own n."},
  {"return":1,"vars":{"rest":1},"lines":"2-3","text":"n is 1, so this call returns 1. The call above carries on."},
  {"return":2,"vars":{"rest":2},"lines":"3-4","text":"2 × 1 is 2, returned to the first call."},
  {"return":6,"lines":"4","text":"3 × 2 is 6, and no calls are left."}]}
</in-stack>
```
- `call` opens a call. `return` closes the newest one and shows the value it gave back. A step with neither stays in the same call.
- `vars` are set in the call that is running after the step, so with `return` they belong to the caller. List only what changed.
- `code` and `lines` are optional and work as in `code`. If the code contains `<`, wrap the JSON in `<script type="application/json">`.
