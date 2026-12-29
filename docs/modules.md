---
order: 11.47
group: Code
title: Modules
shows: a function's signature and everything that uses it, growing outwards through modules and packages
reader: Clicks a symbol to add its callers around it with the calls they make, and goes on from any caller
after: Go to definition and find references in a code editor
---
```html
<in-modules>
{"title":"Who charges the customer",
 "packages":{
  "payments":{"api":["charge(amount: number, currency: string, note?: string): Receipt","refund(receipt: Receipt): void","receiptFor(id: string): Receipt"]},
  "shop":{
   "orders":["pay(order: Order): void","cancel(order: Order): void","listOrders(): Order[]","orderTotal(order: Order): number"],
   "plans":["renew(plan: Plan): void","pause(plan: Plan): void","upgrade(plan: Plan): void"]},
  "web":{"checkout":["onSubmit(): void","applyCode(code: string): void"],"account":["onCancel(): void","onOpen(): void"]}},
 "uses":[
  "shop/orders.pay > payments/api.charge: order.total, 'GBP', order.id",
  "shop/plans.renew > payments/api.charge: plan.price, plan.currency",
  "payments/api.refund > payments/api.charge: -receipt.total, 'GBP'",
  "shop/orders.cancel > payments/api.refund: order.receipt",
  "shop/orders.pay > shop/orders.orderTotal: order",
  "web/checkout.onSubmit > shop/orders.pay: cart.order",
  "web/account.onCancel > shop/orders.cancel: order",
  "web/account.onOpen > payments/api.receiptFor: id"]}
</in-modules>
```
- `packages` is `{"package":{"module":["what it exports"]}}`: functions, types, classes or constants. List the ones nobody uses too; they show as gray names. Write `["signature","explanation"]` to explain one.
- `uses` are `"package/module.function > package/module.symbol: argument, argument"`, with the user first. Leave out `.function` for a use at the top of a module, and the `:` part when the symbol is not called.
- A call is shown as code inside the function that makes it, exactly as you write the arguments: `charge(order.total, 'GBP')`. Use single quotes for strings. More arguments than the function takes is an error.
- `start` is optional: `["payments/api.charge"]` is open at the start. Without it, that is the symbol with most uses.
- `steps` are optional: `{"on":"shop/orders.pay","text":"…"}` opens one more symbol each time.
