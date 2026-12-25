---
order: 13
group: Amounts
title: Dots
shows: shares of a whole, one dot per person or thing
reader: Switches views; the same dots regroup
after: Washington Post, MLU-Explain
---
```html
<in-units>
{"title":"A test is 90% accurate. You test positive. Are you ill?","unit":"people",
 "views":{
  "Everyone":{"Tested":[1000,"gray"]},
  "Who is ill":{"Ill":[10,"orange"],"Not ill":[990,"gray"]},
  "What the test says":{"Ill, positive":[9,"orange"],"Ill, negative":[1,"purple"],"Not ill, positive":[99,"blue"],"Not ill, negative":[891,"gray"]}},
 "note":"108 people test positive and 9 of them are ill: about 8%. Assumes 1 in 100 people is ill."}
</in-units>
```
- Every view must add up to the same total, at most 1,000. Dots keep their order, so list groups in the same order in each view.
- `"per":1000` when a dot stands for more than one.
