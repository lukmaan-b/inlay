---
order: 11.25
group: Code
title: Renders
shows: which UI components render again when one changes
reader: Clicks a component to change its state, and switches memo on or off
after: React DevTools
---
```html
<in-renders>
{"title":"What renders again when something changes?",
 "tree":{"App":{"Header":["Logo","Search"],"ProductList":["Product 1","Product 2"],"Basket":["Total"]}},
 "memo":["Header","ProductList"],
 "passes":["App>ProductList"],
 "start":"App"}
</in-renders>
```
- `tree` has one root. An object holds components with children, a list holds the ones at the end.
- `memo` lists the components the reader can wrap in memo. All are off at the start.
- `passes`: `App>ProductList` means App passes its state to ProductList as a prop, so memo cannot skip it.
- `start` is the component that has changed when the page opens. Leave it out to begin with nothing rendered.
