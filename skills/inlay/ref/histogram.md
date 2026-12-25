# in-histogram
Shows how values are spread, and what counts as typical.
```html
<in-histogram>
{"title":"Page load times: which number is typical?","unit":"ms","sim":{"shape":"lognormal","mean":240,"sd":190,"n":2000}}
</in-histogram>
```
- Real data: `"values":[…]`. Without data: `"sim"` with `shape` normal, lognormal or uniform, plus `mean`, `sd`, `n`. It is then labelled as simulated.
- `bins` and `at` (where the line starts) are optional.
