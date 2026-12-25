---
order: 20
group: Guessing
title: Draw
shows: a trend the reader probably has wrong
reader: Draws the missing years, then compares with the real line
after: NYT You Draw It
---
```html
<in-draw>
{"title":"How many people use the internet?","label":"Share of the world's population","unit":"%",
 "x":[2006,2008,2010,2012,2014,2016,2018,2020,2022,2024],"y":[17,23,29,34,38,44,50,60,68,72],"from":2010,
 "text":"The largest jump over two years was from 2018 to 2020.",
 "note":"Source: [World Bank and ITU](https://data.worldbank.org/indicator/IT.NET.USER.ZS), rounded."}
</in-draw>
```
- Everything after `from` is hidden until the reader has drawn it or skips. `text` appears with the answer.
