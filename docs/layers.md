---
order: 25
group: Looking
title: Layers
shows: a stack where each level rests on the one below
reader: Pulls the layers apart and picks one out
after: ciechanow.ski
---
```html
<in-layers>
{"title":"The four layers a message passes through",
 "layers":[
  {"label":"Application","text":"What you want to say, such as an HTTP request."},
  {"label":"Transport","text":"TCP numbers the pieces and sends lost ones again."},
  {"label":"Internet","text":"IP adds the addresses that routers read."},
  {"label":"Link","text":"Carries it over one cable or radio hop."}]}
</in-layers>
```
- Top layer first. Each layer gets its own colour; set `color` to choose it. `text` is optional. `"apart":0` starts with the stack closed.
