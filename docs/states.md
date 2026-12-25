---
order: 3
group: Connections
title: States
shows: what state a thing is in, and which events change it
reader: Sends events; ones that do nothing in the current state are greyed out
after: Statecharts
---
```html
<in-states>
{"title":"A parcel",
 "states":{"made":"Label made","van":"In transit","door":"Out for delivery","home":{"label":"Delivered","color":"green"},"depot":{"label":"Held at depot","color":"orange"}},
 "start":"made",
 "moves":["made>van: collected","van>door: loaded on van","door>home: handed over","door>depot: nobody in","depot>door: rebooked","depot>home: picked up"]}
</in-states>
```
- `states` may be a plain list. Give a state `text` to have it listed underneath.
- Each move is `from>to: event`. One event may leave several states.
