# in-queue
Shows why lines form, and what more capacity does.
```html
<in-queue>
{"title":"When does the server fall behind?","job":"request","worker":"server","arrive":4,"workers":3,"each":0.6,"limit":60}
</in-queue>
```
- `arrive` is jobs a second, `each` is seconds per job, `limit` is how many can wait before new ones are turned away (optional).
- `speed` runs it faster than real time. Arrivals and job times are random; `"steady":true` makes every job take the same time.
