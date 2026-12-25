---
order: 23.5
group: Looking
title: Matrix
shows: which options have which features
reader: Chooses which options to compare and shows only the rows where they differ
after: Comparison tables
---
```html
<in-matrix>
{"title":"Which ticket do I need?",
 "options":["Day","Weekly","Annual"],
 "rows":{"Price":["£12","£45","£1,800"],"Trains":[true,true,true],"Buses":[false,true,true],"Travel before 9:30":[false,true,true],"Refund":[false,false,true],"Bring a bicycle":[true,true,true]},
 "about":{"Refund":"For whole weeks not used."},
 "note":"Example prices."}
</in-matrix>
```
- Two to five `options`. Each row has one value per option: `true`, `false` or a short text.
- `about` adds a line of explanation under the name of a row.
