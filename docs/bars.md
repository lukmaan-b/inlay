---
order: 12
group: Amounts
title: Bars
shows: ranked amounts, and how the ranking changes
reader: Switches sets; bars re-sort and mark where they were
after: NYT, Josh Comeau
---
```html
<in-bars>
{"title":"The most populous countries, then and now","unit":"million",
 "series":{
  "1960":{"China":667,"India":436,"United States":181,"Indonesia":88,"Brazil":72,"Pakistan":46,"Nigeria":45},
  "1990":{"China":1135,"India":865,"United States":250,"Indonesia":184,"Brazil":149,"Pakistan":116,"Nigeria":97},
  "2024":{"China":1409,"India":1451,"United States":340,"Indonesia":283,"Brazil":212,"Pakistan":251,"Nigeria":233}},
 "mark":["India","Nigeria"],
 "note":"Source: [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL). A chosen set of seven countries."}
</in-bars>
```
- All sets share one scale. For a single set use `"values":{"label":number}`.
- `mark` keeps the colour for the bars that matter. `"sort":false` keeps your order. `colors` sets a colour per label.
