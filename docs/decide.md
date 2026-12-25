---
order: 3.5
group: Connections
title: Decide
shows: questions that lead to an answer: troubleshooting, choosing, policies
reader: Answers each question and watches the route light up; clicks any result to see how to reach it
after: Troubleshooting guides
---
```html
<in-decide>
{"title":"The internet is not working",
 "ask":{"one":{"q":"Does it fail on every device?","to":{"Yes":"light","No":"near"}},
  "light":{"q":"Is the router light green?","to":{"Yes":"wait","No":"plug"}},
  "near":{"q":"Does it work next to the router?","to":{"Yes":"signal","No":"device"}}},
 "ends":{"wait":{"label":"Call your provider","text":"The router is fine, so the fault is outside your home."},
  "plug":{"label":"Restart the router","text":"Turn it off, wait 30 seconds, then turn it on."},
  "signal":{"label":"Move the router","text":"The signal is too weak where you use the device."},
  "device":{"label":"Restart the device","text":"Other devices work, so the connection is fine."}}}
</in-decide>
```
- `ask` holds the questions. `to` gives each answer and what it leads to: another question or an end. It may lead back to an earlier question.
- An end is a label, or `{"label","text","color"}`. Ends are green unless `color` says otherwise.
- The first question in `ask` comes first, unless `start` names another.
