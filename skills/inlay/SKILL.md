---
name: inlay
description: Interactive diagrams and charts as small HTML web components, written as a tag with JSON inside. Use when an HTML page, document, article or artifact needs a diagram, chart, animation or interactive figure, such as a flow, sequence, state machine, tree, timeline, project plan (Gantt), swimlane, decision tree, feature comparison table, priority quadrant, waterfall chart, annotated command or URL, plot, comparison, stepped algorithm, code walkthrough, call stack, object references, event loop, threads, code diff, database schema, class diagram or Git history, or when the user mentions Inlay or in-* tags.
---

# Inlay

1. Pick components from the list.
2. `node <this folder>/inlay.mjs show flow plot` prints the format of each, with an example. Only show the ones you will use. There is no need to read `dist/`.
3. Write the tags in the page where the figure belongs:
   ```html
   <in-flow>
   {"nodes":{"a":"Browser","b":"Server"},"edges":["a>b: request"]}
   </in-flow>
   ```
4. `node <this folder>/inlay.mjs inline page.html` checks the data and puts the needed scripts in the page. The page then works offline as one file. Run it again after any change.

For a site with many pages, `bundle flow plot -o inlay.js` writes one script to share. `check page.html` only checks.

## Components
<!-- list -->
**Connections**
- `flow` how parts connect, and the route something takes through them
- `impact` what else stops when one part fails
- `sequence` messages between parties, in order
- `states` what state a thing is in, and which events change it
- `decide` questions that lead to an answer: troubleshooting, choosing, policies
- `tree` a hierarchy: folders, categories, an organisation
- `nest` a system at several levels of detail
- `sankey` where an amount comes from and where it ends up
- `cycle` stages that repeat

**Order**
- `timeline` things that overlap in time: eras, requests, projects
- `plan` tasks with dates, and what each one waits for
- `lanes` a process, and who does each step
- `cells` an algorithm at work on a list
- `scroll` a picture that changes as the reader scrolls the text

**Code**
- `code` what code does, line by line
- `stack` function calls opening and returning, each with its own values
- `refs` which variables refer to the same object, and what a copy does
- `loop` the JavaScript event loop, and why callbacks run in the order they do
- `search` how a search finds a route through a map or a network
- `threads` how the order that threads run in changes the result
- `renders` which UI components render again when one changes
- `tables` database tables, their columns and which column refers to which
- `classes` classes, what each one has, and how they relate
- `packages` classes inside their modules and packages, and which links cross those boundaries
- `modules` a function's signature and everything that uses it, growing outwards through modules and packages
- `branches` commits, branches, merges and rebases in Git
- `diff` what changed between two versions of some code, and why

**Amounts**
- `bars` ranked amounts, and how the ranking changes
- `units` shares of a whole, one dot per person or thing
- `waterfall` how a starting amount becomes a final one, change by change
- `heat` one number for every pair of things
- `histogram` how values are spread, and what counts as typical
- `plot` how one amount depends on another
- `split` dividing a fixed total, and what each division leads to
- `scale` sizes that differ by thousands or millions of times
- `weigh` a choice between options with several criteria
- `quadrant` items placed on two scales at once, such as effort and value

**Guessing**
- `draw` a trend the reader probably has wrong
- `guess` one surprising number
- `sort` telling categories apart

**Looking**
- `compare` two versions of the same picture
- `matrix` which options have which features
- `hotspots` the parts of a picture, a screenshot or a drawing
- `anatomy` one line of text with each part explained: a command, a web address, a file name
- `layers` a stack where each level rests on the one below

**In the words**
- `text` a calculation inside a sentence
- `formula` what each symbol does in an equation

**Running**
- `queue` why lines form, and what more capacity does
<!-- /list -->

## All components
- Optional keys: `title`, `hint` (`""` hides it), `note`.
- `"steps":[{"text":"…"}]` adds Back, Next and Play where the format has steps.
- Colours: `blue orange green purple red gray`. Leave it out unless it means something: red failed, green done or right, orange weakened or compared. Blue also marks what is active, so avoid it for boxes.
- Text can hold `**bold**`, `` `code` ``, `[link](https://…)` and `[blue|word]`, a word marked with its colour.
- JSON containing `<` goes in `<script type="application/json">` inside the tag. No blank lines if the tag sits in Markdown.
- Text colour, background and dark mode follow the page. The typeface is Nunito, added by `inline` (33 KB, or 48 KB if the page has accented letters; left out if the page sets `--in-font`). Override with CSS: `--in-font`, `--in-ink`, `--in-bg`, `--in-lit` (the active colour), `--in-blue` and so on.
- From script: `el.data = {…}`, `el.step = 2` (from 0), and the `in-change` event.

One figure should make one point. State that point in the text too, since many readers never touch a figure.
