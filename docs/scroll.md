---
order: 11
group: Order
title: Scroll
shows: a picture that changes as the reader scrolls the text
reader: Scrolls; the picture stays put and follows the paragraph
after: NYT, R2D3, The Pudding
---
```html
<in-scroll>
 <in-layers slot="stage">{"title":"Inside the Earth","layers":[{"label":"Crust","color":"green"},{"label":"Mantle","color":"orange"},{"label":"Outer core","color":"red"},{"label":"Inner core","color":"purple"}]}</in-layers>
 <section><h3>Crust</h3><p>Solid rock, about 5 km thick under the oceans and up to 70 km under mountains.</p></section>
 <section><h3>Mantle</h3><p>About 2,900 km of hot rock. It is solid, but it creeps a few centimetres a year.</p></section>
 <section><h3>Outer core</h3><p>Liquid iron and nickel, about 2,200 km deep. Its movement makes the magnetic field.</p></section>
 <section><h3>Inner core</h3><p>A solid ball about 1,220 km in radius. It is as hot as the surface of the sun, but the pressure keeps it solid.</p></section>
</in-scroll>
```
- `slot="stage"` can be any component with steps, or in-bars, in-units (one view per section) or in-layers (one layer per section).
- Section 1 shows step 1, and so on. Override with `data-step="0"` (counts from 0).
- Readers tend to follow plain steps better than scrolling, so use this for stories. It needs the full page height.
