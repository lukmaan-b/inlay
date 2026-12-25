---
order: 11.3
group: Code
title: Tables
shows: database tables, their columns and which column refers to which
reader: Points at a table or column to see what it is joined to
after: Entity relationship diagrams
---
```html
<in-tables>
{"title":"The tables behind a small shop",
 "tables":{
  "customers":["id* integer","name text","email text"],
  "orders":["id* integer","customer_id integer > customers.id","placed_at date"],
  "order_items":["order_id integer > orders.id","product_id integer > products.id","quantity integer"],
  "products":["id* integer","name text","price decimal"]}}
</in-tables>
```
- A column is `"name type"`. `*` after the name marks the primary key. `> table.column` marks what it refers to.
- `steps` are optional: `{"path":"customers>orders>order_items","text":"…"}` follows the joins, and `"on":["orders.placed_at"]` marks a table or column.
