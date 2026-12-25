---
order: 11.6
group: Code
title: Diff
shows: what changed between two versions of some code, and why
reader: Steps through the changes, or switches between before and after
after: Code review tools
---
```html
<in-diff>
{"title":"Loading a user, before and after",
 "before":["function loadUser(id) {","  return fetch('/users/' + id)","    .then(res => res.json());","}"],
 "after":["async function loadUser(id) {","  const res = await fetch('/users/' + id);","  if (!res.ok) throw new Error('Not found');","  return res.json();","}"],
 "steps":[
  {"old":"1","new":"1","text":"async lets the function wait with await."},
  {"old":"2","new":"2","text":"await replaces the first half of the promise chain."},
  {"new":"3","text":"fetch does not fail on a 404, so the status has to be checked."},
  {"old":"3","new":"4","text":"The result is returned as before."}]}
</in-diff>
```
- `before` and `after` are lists of lines, or strings with `\n`. The changes are worked out.
- `steps` are optional. `old` is lines in `before`, `new` is lines in `after`: `"2"`, `"2-4"`, `"1,3"`.
- If the code contains `<`, wrap the JSON in `<script type="application/json">`.
