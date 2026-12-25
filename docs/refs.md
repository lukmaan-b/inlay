---
order: 11.21
group: Code
title: Refs
shows: which variables refer to the same object, and what a copy does
reader: Steps through code while the arrows and values change
after: Python Tutor
---
```html
<in-refs>
{"title":"Why changing b also changes a",
 "code":["const a = { name: 'Ada', tags: ['new'] };","const b = a;","b.name = 'Bo';","const c = { ...a };","c.name = 'Cy';","c.tags.push('vip');"],
 "steps":[
  {"lines":"1","vars":{"a":"@one"},"objects":{"one":{"name":"Ada","tags":"@tags"},"tags":["new"]},"text":"a refers to an object, which refers to an array."},
  {"lines":"2","vars":{"b":"@one"},"text":"No copy is made. b refers to the same object."},
  {"lines":"3","objects":{"one":{"name":"Bo","tags":"@tags"}},"text":"The change shows through both a and b."},
  {"lines":"4","vars":{"c":"@two"},"objects":{"two":{"name":"Bo","tags":"@tags"}},"text":"Spreading makes a new object, but tags still refers to the old array."},
  {"lines":"5","objects":{"two":{"name":"Cy","tags":"@tags"}},"text":"Only c changes, because it has its own name."},
  {"lines":"6","objects":{"tags":["new","vip"]},"text":"The array is shared, so a, b and c all see the new tag."}]}
</in-refs>
```
- A value `"@id"` refers to the object with that id. Objects can refer to each other, so linked lists work too.
- `vars` and `objects` carry over to later steps, so list only what changed. Give a changed object in full. `"-"` removes one.
- An object that nothing refers to gets a dashed outline. `code` and `lines` are optional.
