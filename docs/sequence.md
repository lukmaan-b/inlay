---
order: 2
group: Connections
title: Sequence
shows: messages between parties, in order
reader: Steps through the messages; later ones stay faint until reached
after: Sequence diagrams, made steppable
---
```html
<in-sequence>
{"title":"Signing in with another account",
 "actors":["You","Shop","Google"],
 "steps":["You>Shop: Continue with Google | You ask the shop to let you in.",
  "Shop>Google: Who is this? | The shop sends your browser to Google with its own ID.",
  "You>Google: Password | You type it on Google's page. The shop never sees it.",
  "Google~>Shop: One-time code | The code is useless without the shop's secret.",
  "Shop>Google: Code and secret | Sent between servers, out of the browser's reach.",
  "Google~>Shop: Name and email | Now the shop knows who you are.",
  "Shop~>You: Signed in | The shop starts a session of its own."]}
</in-sequence>
```
- `A>B: label | explanation`. `A~>B` is dashed, for replies. `A>A` is a message to itself.
- Actor names in `steps` must match `actors` exactly.
