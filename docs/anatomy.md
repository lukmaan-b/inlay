---
order: 24.5
group: Looking
title: Anatomy
shows: one line of text with each part explained: a command, a web address, a file name
reader: Points at a part to find its explanation
after: explainshell
---
```html
<in-anatomy>
{"title":"The parts of a web address",
 "text":"https://shop.example.com/books/fiction?sort=price#reviews",
 "parts":[["https","Protocol","How the browser talks to the server. The s means it is encrypted."],
  ["shop.example.com","Host","Which server to ask."],
  ["/books/fiction","Path","Which page on that server."],
  ["sort=price","Query","Extra settings for the page, as name=value."],
  ["reviews","Fragment","Where to scroll to. It is never sent to the server."]]}
</in-anatomy>
```
- Each part is `["the exact text", "name", "explanation", "colour"]`, in the order they appear. The colour is optional.
- Text that belongs to no part is shown plain. Works best under about 80 characters.
