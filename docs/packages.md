---
order: 11.45
group: Code
title: Packages
shows: classes inside their modules and packages, and which links cross those boundaries
reader: Points at a package, module or class to see what crosses its boundary, and reads what depends on what
after: UML package diagrams, C4 model
---
```html
<in-packages>
{"title":"Where the payment code lives",
 "packages":{
  "shop":{"basket":["Basket"],"orders":["Order"]},
  "payments":{"api":["Payment","Refundable"],"methods":["Card","BankTransfer"]}},
 "classes":{
  "Basket":["items: Item[]","total(): number"],
  "Order":["id: string","pay(by: Payment)"],
  "Payment":{"kind":"abstract","has":["amount: number","charge()","receipt(): string"]},
  "Refundable":{"kind":"interface","has":["refund()"]},
  "Card":["last4: string","charge()"],
  "BankTransfer":["iban: string","charge()"]},
 "links":["Order~Basket: reads","Order~Payment: uses","Card>Payment: extends","BankTransfer>Payment: extends","Card~Refundable: implements"]}
</in-packages>
```
- `packages` is `{"package":{"module":["Class"]}}`. A package without modules is a plain list of classes. Every class goes in exactly one place.
- `classes` and `links` are written as in `classes`. Give a class an empty list `[]` to show only its name.
- What each package and module depends on is worked out from the links and listed. Two that depend on each other are pointed out.
- `steps` are optional: `{"path":"Order>Payment","on":["payments/api"],"text":"…"}`. `on` takes a class, a member, a package or `package/module`.
- Best with up to about 12 classes. For more, leave out the members.
