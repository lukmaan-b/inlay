---
order: 0
group: Connections
title: Flow
shows: how parts connect, and the route something takes through them
reader: Steps through a route and watches a lit line run along it; points at a box to see its links
after: ngrok, samwho.dev
---
```html
<in-flow>
{"title":"What happens when you open a product page",
 "nodes":{"you":{"label":"Browser","kind":"person"},"cdn":"CDN","app":"App server","cache":{"label":"Cache","kind":"store"},"db":{"label":"Database","kind":"store"},"q":{"label":"Queue","kind":"queue"},"mail":{"label":"Email service","kind":"external"}},
 "edges":["you>cdn: page","cdn>app: not cached","app>cache: look up","app>db: query","app>q: order placed","q>mail"],
 "steps":[
  {"path":"you>cdn>you","text":"The page is already stored at the CDN, so it comes straight back."},
  {"path":"you>cdn>app>cache","text":"Not stored there. The app server looks in its own cache."},
  {"path":"app>db>app>cdn>you","text":"Not in the cache either, so it asks the database and sends the page back."},
  {"path":"app>q>mail","text":"After an order, the email is queued. The buyer does not wait for it."}]}
</in-flow>
```
- `kind`: store, queue, person, external. `color` and `text` on a node are optional; `text` is listed under the drawing.
- `path` may go back along an edge, and may be a list of paths that run at the same time. `"on":["db"]` marks boxes without movement.
- Without `steps` it is a still diagram that highlights links on hover. `a~b` draws a dashed edge.
