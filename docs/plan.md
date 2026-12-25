---
order: 8.4
group: Order
title: Plan
shows: tasks with dates, and what each one waits for
reader: Makes a task take longer and sees what else moves, and whether the finish does
after: Project schedules
---
```html
<in-plan>
{"title":"Opening a second shop","start":"2027-03-01","unit":"day",
 "tasks":[["Sign the lease",5],["Fit out the shop",20,"Sign the lease"],["Hire staff",12,"Sign the lease"],["Train staff",5,"Hire staff"],["Stock the shelves",4,"Fit out the shop"],["Open",1,["Train staff","Stock the shelves"]]],
 "note":"Every day counts, weekends included."}
</in-plan>
```
- Each task is `["name", length, waits for, "text"]`. It waits for one name or a list of names, listed above it. `text` is optional.
- A task starts as soon as everything it waits for has ended. Dates are worked out from `start`; without it the axis counts from 0.
- `unit` is `day` or `week`.
