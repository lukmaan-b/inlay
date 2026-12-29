# Inlay

Interactive diagrams as web components, plus the skill that lets Claude use them. This file sets how they look and move. Every component follows it. If a component and this file disagree, the component is wrong.

The style was picked by the user from live options: **Colour 1 (blue and orange), Typography 2 (Nunito), Look D (solid shapes), Movement 3 (leaves a trail), Arrival 2 (pale fill), Speed 2 (400 ms), Arrows 3 (rounded solid heads)**. Change the style only when the user asks, and change this file in the same edit.

## What it should feel like

Flat, solid and quick. Filled shapes on a white page, thick lines, one rounded typeface, and one blue that says "here, now". Nothing is decorated. The reader should notice the thing being explained, never the effect that shows it.

Three tests for any change:
1. **Still:** a screenshot looks finished without any motion.
2. **Squint:** the one thing that matters now is the only strong colour in the drawing.
3. **Press Next five times fast:** it keeps up, and never makes you wait.

## Colour

Use the tokens in `src/shared/core.js`. Never write a hex value in a component.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | page, `#fff` | page, `#16181c` | behind everything |
| `--ink` | page, `#20242b` | page, `#e9ecef` | text, handles, the main button, arrows in play |
| `--dim` | ink 72% | ink 72% | secondary text |
| `--box` | `#e9ecf0` | `#262a32` | every shape at rest, and buttons |
| `--panel` | half of `--box` | half of `--box` | large areas behind shapes |
| `--rest` | `#b2bbcb` | `#586276` | arrows and connectors at rest |
| `--line` | `#dbdfe7` | `#2f353f` | grid lines and dividers, 1 px |
| `--lit` | `#2b62c9` | `#6c9cf0` | the active thing: moving line, active outline |
| `--tint` | `#d6e1f5` | `#2b384f` | fill of the active thing |

Categories, in this order: `blue #2b62c9`, `orange #d9822b`, `green #2c8a5a`, `purple #8250c4`, `red #c9344f`, `gray`. Dark: `#6c9cf0 #d9822b #3fa372 #a583e6 #e2607a`.

- **`--lit` means "active now"** in any diagram with boxes and arrows. Do not also use blue there as a category.
- Red means failed or wrong. Green means done or right. Orange means weakened, compared or changed.
- Colour never carries meaning alone. There is always a label, a mark or text as well. Orange next to green is hard for some readers to tell apart, and orange is below 3:1 on white, so both always need labels.
- A colour with no meaning is `gray`. The exceptions are `layers` and `nest`, where every layer or box gets its own colour in the order above, so that they can be told apart. Inside a `nest` box, the background is a pale version of that box's colour. The headings in `tables` and the lanes in `branches` are coloured for the same reason, without blue, because their lines light up. In `branches` the first lane, usually main, is green, and commits still to come are a pale version of their lane's colour, not gray. The people in `lanes`, the corners of `quadrant`, the options in `matrix`, the parts in `anatomy`, the questions (purple) and ends (green) in `decide`, the queues in `loop`, the threads in `threads` and memo in `renders` do the same. In `classes` the heading colour is the kind: green for a class, orange for abstract, purple for an interface. In `packages` each package has its own pale colour, and its modules a stronger shade of the same one, with white class boxes so they stand out. In `modules` a symbol has the colour of its package. It reads as code: the signature, and inside it the calls that are drawn, never a sentence or a list of parameters and values. The other symbols of a module are small gray names, because they are not in use in the drawing. An area that is pointed at takes only the outline and keeps its colour. A selected layer keeps its colour and takes an ink outline.
- Text is `--ink` or `--dim`, or `--bg` on a solid fill, such as a tick on a green chip. Never a category colour, except a symbol in `formula` that is matched to its slider.

## Type

**Nunito**, for everything except code, which uses the system monospace. Its rounded letter ends match the rounded shapes. `inline` and `bundle` put the font in the page. It is cut to the characters in `SMALL` in `inlay.mjs`; a page with accented letters gets the full Latin font instead. If a component draws a new symbol that Nunito has, add it to `SMALL`. A page can set `--in-font` to use its own.

| | Size | Weight |
|---|---|---|
| Title | 18 | 800 |
| Main figure | 22 to 27 | 800 |
| Body, steps | 15 | 600 |
| Label in a shape, button | 14 to 15 | 700 |
| Label on an arrow, hint, axis | 13 to 14 | 600 |

- Nothing under 13 px. Weights are 600, 700 and 800 only (code is 500), so nothing looks thin beside the solid shapes.
- Active text goes from `--dim` to `--ink`. Labels in a drawing also go up one weight; lists do not, because the lines would wrap differently. Text never changes size or takes the active colour.
- Sentence case. No all-caps labels, no letter-spacing, no italics.
- A label goes beside its arrow, on the outer side, not on top of it. It sits on the line only where there is no room, and then the halo keeps it readable.
- Text over a line gets a page-coloured halo. Text on a shape or band never does.

## Shape

- **Shapes are filled and have no outline.** An outline means active. The exceptions are dashed: something external, or an empty slot.
- Corners: 9 px for boxes, panels and buttons; 4 px for bars, cells in a grid and other data marks; 0 where parts are joined into one bar, and for histogram bins.
- Lines: 2.4 px for arrows and connectors, 4 px for the lit line and the active outline, 3 px for plotted lines, 1 px for grids.
- Arrows are drawn with `K.wire`, never by hand. The head is solid, about 15 px wide, with round corners to match the boxes. It stops 5 px before the shape, so it never merges with an active outline.
- A curve finishes turning before the head: the last 22 to 24 px are straight. Otherwise the head looks crooked. An arrow that is nearly straight is made straight. In `packages` a line that has to go round a box turns at right angles with corners of up to 18 px, and never passes behind a box or a heading.
- The hollow head in `classes` for `extends` and `implements` is the exception to solid, because programmers already know it. Lines between commits in `branches` have no heads and are 4 px.
- Shapes that touch get a thin page-coloured gap between them.
- Anything that can be dragged is a solid ink circle or chip. Nothing else is a solid ink circle.
- Buttons are `--box` with no border. The one main button, and the chosen option in a set, are solid ink.
- Drawings are laid out at real pixel size and re-laid when the width changes. They are never scaled down to fit.

## Active state

There is one active look, used for arrival, selection and the current item: **4 px `--lit` outline and `--tint` fill.** In lists and tables it is the `--tint` fill alone. In a chart whose data is already blue, use an ink outline.

Things related to the active one (its neighbours, what sits under it) take the `--tint` fill without the outline. Everything else stays at rest; it is not faded away. The one exception is a chart with a cursor or cut-off, where the data outside it drops to 40% of its own colour.

## Movement

Motion shows what changed or which way something goes. If it shows neither, cut it.

**Along an arrow** (`K.trace`, never written by hand):
1. The arrow is always there. It never disappears and never grows from nothing.
2. A lit line runs over it in the direction of travel, then splits and closes around the box. This is **one motion**: no pause or change of speed where the line meets the box.
3. As the outline closes, the box takes the pale fill.
4. **The trail stays.** Every arrow and box already passed in this step stays lit, so the end frame shows the whole route.
   - If the route goes back along an arrow, the old lit line clears and a new one runs the other way, with a head of its own pointing the way it travels. If the step went both ways, both heads stay lit. If it only went back, the arrow's own head is at rest.
   - Where only one thing can be current (`states`, `sequence`, `cycle`), the arrows keep the trail but only the current box is lit. `cycle` keeps only the latest move, since after one lap every arrow would be lit.
5. A dashed arrow is lit as a dashed line.

**Timing**

| | Time | Constant |
|---|---|---|
| One arrow and its box | 400 ms | `K.HOP` |
| Anything changing place, size or value | 240 ms | `K.MOVE` |
| A line drawn as an answer | 600 ms at most | `K.DRAW` |
| While dragging | 0, it follows the hand | |

- Starts fast and settles gently. Never linear for one movement, never a slow start, no bounce or overshoot.
- A new press replaces the running animation at once. Input is never blocked.
- `Play` waits for the movement to finish.
- Nothing moves on its own: no loops, idle pulses or entrance animations. `queue` runs only after Start.
- With reduced motion set, go straight to the end frame.

## Never

- Glows, blurs, drop shadows or gradients
- A dot, ball or packet travelling along a line
- An arrow that is removed so that it can be drawn again
- Fading in, sliding up, scaling up or bouncing for effect
- Thin grey outlines around boxes, or cards inside cards (`packages` and `modules` are the exceptions, since the nesting is their subject)
- Neon or saturated colour on black
- A second accent colour for "active"
- Emoji or icons used as decoration
- Explanations that are only visible after a click. In `modules` the reader builds the drawing by clicking symbols, so one symbol is open at the start, and every symbol in full says how many references it has

## Words in examples

Plain and literal, for any reader. No metaphors. Any topic, not only software. Invented figures are labelled as examples.

## Working here

- `docs/<name>.md` is the source for each component's format, example and gallery text. `skills/inlay/ref`, `dist`, the list in `SKILL.md` and `site/index.html` are generated, so never edit them.
- `npm run build`, then `npm run check`. With `npm run dev`, run `scripts/drive.js` in the gallery at `localhost:5240`.
- `src/shared/core.js` goes into every page, so only put something there if most diagrams use it. Otherwise put it in a part next to it. The build finds the parts a component needs from the `K.` names it uses; a new part has to be added to `PARTS` in `build.mjs` and `ORDER` in `inlay.mjs`.
- Then look at it: light and dark, 780 px and 343 px wide, and frozen in the middle of a movement. Passing checks does not mean it looks right.
- Keep `SKILL.md` short. It is loaded into context each time the skill is used. Style rules belong here, not there.
