---
order: 5
group: Connections
title: Nest
shows: a system at several levels of detail
reader: Clicks a box to go inside it, and uses the path to come back out
after: C4 model, Bret Victor
---
```html
<in-nest>
{"label":"Online shop","text":"Three parts, each run by a different team.",
 "kids":[
  {"label":"Storefront","text":"What shoppers see.","kids":[{"label":"Product pages","text":"Built ahead of time and stored at the CDN."},{"label":"Basket","text":"Stored in the browser until checkout."},{"label":"Checkout","text":"The only page that sends data to the payment service."}]},
  {"label":"Orders","text":"Turns a basket into a delivery.","kids":[{"label":"Order service","text":"Owns the order record.","kids":["Create order","Cancel order","Refund"]},{"label":"Stock","text":"Holds items for 15 minutes during checkout."}]},
  {"label":"Back office","text":"Used by staff only.","kids":["Product editor","Reports"]}]}
</in-nest>
```
- `kids` can be nested to any depth. A kid may be just a string. `text` is optional. Each box gets its own colour; set `color` to choose it.
- The names inside a closed box are shown on it.
