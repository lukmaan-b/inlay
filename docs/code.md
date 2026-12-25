---
order: 11.1
group: Code
title: Code
shows: what code does, line by line
reader: Steps through lines beside the live values
after: growingSWE
---
```html
<in-code>
{"title":"The largest number that divides both 48 and 18",
 "code":["function gcd(a, b) {","  while (b !== 0) {","    const r = a % b;","    a = b;","    b = r;","  }","  return a;","}"],
 "steps":[
  {"lines":"1","vars":{"a":48,"b":18},"text":"Start with the two numbers."},
  {"lines":"3","vars":{"r":12},"text":"48 divided by 18 leaves 12."},
  {"lines":"4-5","vars":{"a":18,"b":12},"text":"Move both along: 18 and 12."},
  {"lines":"3-5","vars":{"r":6,"a":12,"b":6},"text":"18 divided by 12 leaves 6."},
  {"lines":"3-5","vars":{"r":0,"a":6,"b":0},"text":"12 divided by 6 leaves nothing."},
  {"lines":"7","text":"`b` is 0, so the answer is 6."}]}
</in-code>
```
- `code` is a list of lines, or one string with `\n`. Lines count from 1: `"2"`, `"2-4"`, `"1,3"`.
- `vars` lists only what changed in that step; the rest carries over.
- If the code contains `<`, wrap the JSON in `<script type="application/json">`.
