# in-renders
Shows which UI components render again when one changes.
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
