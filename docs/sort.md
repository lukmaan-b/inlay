---
order: 22
group: Guessing
title: Sort
shows: telling categories apart
reader: Puts each item in a box and is told why
after: Brilliant
---
```html
<in-sort>
{"title":"To a botanist, which of these are berries?","bins":["A berry","Not a berry"],
 "items":{"Banana":["A berry","It grows from one ovary and is fleshy all through."],"Strawberry":["Not a berry","The red part is not from the ovary. The specks on it are the fruits."],"Tomato":["A berry","One ovary, soft flesh, seeds inside."],"Raspberry":["Not a berry","It is a cluster of many tiny fruits."],"Pumpkin":["A berry","A berry with a hard rind."],"Cherry":["Not a berry","It has a stone, which makes it a drupe."]}}
</in-sort>
```
- Each item is `"name":["bin","reason"]`. Two to four bins. The reason is shown whether the answer was right or wrong.
