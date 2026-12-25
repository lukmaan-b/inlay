---
order: 24
group: Looking
title: Hotspots
shows: the parts of a picture, a screenshot or a drawing
reader: Matches numbers on the picture with lines in a list
after: ciechanow.ski, textbook figures
---
```html
<in-hotspots>
 <script type="application/json">{"title":"What makes a bicycle go and stop","spots":[
  {"x":43,"y":72,"label":"Chainring","text":"The pedals turn it, and it pulls the chain."},
  {"x":21,"y":72,"label":"Rear sprocket","text":"A smaller sprocket turns the wheel more times per pedal turn, and is harder to push."},
  {"x":70,"y":19,"label":"Brake lever","text":"Pulls a cable that squeezes pads against the rim."},
  {"x":75,"y":47,"label":"Rim brake","text":"Rubbing slows the wheel, and the pads and rim warm up."}]}</script>
 <svg viewBox="0 0 400 230" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="84" cy="166" r="54"/><circle cx="316" cy="166" r="54"/><circle cx="172" cy="166" r="15"/><circle cx="84" cy="166" r="7"/><path d="M84 159L172 151M84 173L172 181M84 166L148 82L172 166ZM148 82H282L172 166M148 82L142 62M126 60H158M316 166L276 60M276 60L268 44H292"/></svg>
</in-hotspots>
```
- Slot one image or svg. `x` and `y` are percent of its width and height.
