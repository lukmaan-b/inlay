---
order: 11.4
group: Code
title: Classes
shows: classes, what each one has, and how they relate
reader: Points at a class to see its relations, and reads what it inherits
after: UML class diagrams, cut down
---
```html
<in-classes>
{"title":"Paying for an order",
 "classes":{
  "Order":["items: Item[]","total(): number","pay(by: Payment)"],
  "Payment":{"kind":"abstract","has":["amount: number","charge()","receipt(): string"]},
  "Card":["last4: string","charge()"],
  "BankTransfer":["iban: string","charge()"],
  "Refundable":{"kind":"interface","has":["refund()"]}},
 "links":["Card>Payment: extends","BankTransfer>Payment: extends","Card~Refundable: implements","Order~Payment: uses"]}
</in-classes>
```
- `kind` is `class` (the default), `abstract` or `interface`. A plain list is a class with those members.
- Links read as a sentence: `Card>Payment: extends`. `~` in place of `>` is dashed, for `implements` and `uses`. Any other label works too, such as `has many`.
- What a class inherits is worked out and listed.
- `steps` are optional: `{"path":"Card>Payment","on":["Payment.receipt"],"text":"…"}`. This suits showing where a method is found.
