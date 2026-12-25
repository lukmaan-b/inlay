---
order: 4
group: Connections
title: Tree
shows: a hierarchy: folders, categories, an organisation
reader: Clicks an item to see its path from the root and all that is under it
after: R2D3
---
```html
<in-tree>
{"title":"Where some familiar animals sit",
 "tree":{"Vertebrates":{
  "Mammals":["Bat","Whale","Human"],
  "Birds":["Penguin","Eagle"],
  "Reptiles":["Snake","Turtle"],
  "Amphibians":["Frog","Newt"],
  "Bony fish":["Seahorse","Salmon"]}}}
</in-tree>
```
- One root. An object holds branches, a list holds end items, a string is an end item with an explanation: `{"src":{"app.js":"Starts the server"}}`.
- Turns into an indented list when there is not enough width.
