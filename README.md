# Inlay

39 interactive diagrams as web components, a gallery of them, and a skill so that Claude can use them without reading their code.

**[Try them in the live gallery](https://lukmaan-b.github.io/inlay/)**

- `gallery/index.html` shows every component live. Open it directly; it needs no server.
- `skills/inlay/` is the skill. It is self-contained, so it can be copied anywhere.
- `RESEARCH.md` says which sites the designs come from and what the evidence says.

## Using the skill

Copy `skills/inlay` to `~/.claude/skills/inlay`. Claude then uses it when a page needs a diagram. It also works by hand:

```
node skills/inlay/inlay.mjs show flow          # the format, with an example
node skills/inlay/inlay.mjs inline page.html   # checks the data and adds the scripts to the page
```

## Licence

The code is under the [MIT licence](LICENSE). The font has its own:

The diagrams embed [Nunito](https://github.com/googlefonts/nunito), cut to fewer characters, under the SIL Open Font License in `skills/inlay/NUNITO-LICENSE.txt`.

## Changing something

| File | What it is |
| --- | --- |
| `src/core.js` | Rendering, theming, steps, dragging, keyboard, text and number formatting |
| `src/graph.js` | Layout for flow, impact, states, tables and classes |
| `src/<name>.js` | One component each |
| `docs/<name>.md` | Its example and notes. The gallery, the skill and the checks all use this one file |

```
npm install
npm run dev      # http://localhost:5240, rebuilds on each reload
npm run build    # writes skills/inlay/dist, skills/inlay/ref, the list in SKILL.md, and the gallery
npm run check    # every example is valid, and broken data gives a clear message
```

`scripts/drive.js` uses every component as a reader would. With the dev server running, paste this in the console of the gallery:

```js
await (0, eval)(await (await fetch('/scripts/drive.js')).text())
```

To add a component, write `src/<name>.js` and `docs/<name>.md`, then build.
