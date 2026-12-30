# Add batch recall

We buy honey from beekeepers, jar it and sell it to shops. Twice this year a lab result came back bad after some of the batch had been sold. The owner traced it through the delivery book with a pencil, and one shop was missed. Build batch recall into this existing system so that:

- a recalled batch stops being sold at once;
- we see straight away which customers had it and how many jars each;
- every one of those customers is told, and none can be overlooked;
- the money is put right with the shops and with the beekeeper.

## Before you write code

The person who wrote this brief has not seen the code. Read it first and find:

- how batches, jars, stock, orders, deliveries, invoices, credits, returns and beekeeper payouts are modelled, and how a sold jar is traced to its batch;
- every path by which honey can be sold, allocated, reserved, packed or delivered, including imports, APIs, scheduled jobs and edits to existing orders;
- roles and permissions, especially those of Tess and Bryn;
- how the system already sends messages, records history and handles money and rounding.

Reuse what exists and follow the project's conventions. If the code conflicts with a rule under "Decided by the owner", keep the rule and report the conflict. If something the feature depends on is missing (for example, deliveries do not record a batch), add the smallest thing that makes it work from now on, and say what cannot be known about older records. Never guess a batch for an old sale.

## Decided by the owner

1. **Anyone in the honey house can start a recall, there and then.** That includes Tess and Bryn. Check their actual accounts or roles can do it; it must not need an owner's or manager's approval.
2. **A recall can be lifted, and the honey goes back on sale.** About one in three is a false alarm.
3. **Nobody can lift a recall without entering the report number of the second lab test that cleared the batch.** There is no override for any role. Enforce this on the server or in the domain layer, not only in the form. Blank or whitespace is not a number.
4. **A shop gets money back only for jars it actually sends back, once we have counted them in here, at the price it paid.** Being on the recall list, being told, or saying jars are on their way creates no credit.
5. **If we have already paid the beekeeper for the batch, that money comes out of their later payouts.** Never take more than half of any one payout. Whatever is still outstanding waits for the next payout, and so on until it is recovered.

## Behaviour to build

The owner left the details below to our judgement, or was not asked about them. Treat them as defaults: adapt them where the code gives a good reason, and report what you changed.

### Starting a recall
- Start it from the batch, in a few steps. Require only a reason; the first lab report number is optional, because the lab may only have rung. Record who and when.
- Recall the whole batch, in every jar size and jarring run. Do not build partial recalls.
- If the system records blending, include every batch or product made from the recalled honey, and show how each is connected. If it does not record blending, do not build it; report the gap.
- A batch can have only one active recall. A double click or two people at once must not create two. After a lift it can be recalled again, and each recall keeps its own history.

### Stopping sales
- From that moment, no path can sell, allocate, pack or dispatch the batch. Enforce it centrally, with a clear message, and make it safe against a sale happening at the same moment.
- Flag open orders containing the batch and block that part from going out. Do not silently delete lines, cancel orders or swap in another batch; staff decide.
- Show the recalled stock still held here, separate from sellable stock.

### Who had it
- Show the list immediately after the recall starts: each customer, contact details, jars delivered (by size), delivery dates and references, jars already returned, and totals. Customers with several deliveries appear once, with the detail available.
- Work it out from recorded sales and deliveries, not a hand-made list. Include deliveries that are out or not yet confirmed, marked as such.
- Show sales with no named customer, such as market sales, as a separate jar count, "cannot be contacted". Also show any difference between jars filled and jars accounted for, if the data allows, and warn when older records may make the list incomplete.
- If a missing delivery is recorded later, that customer must appear on the list as not yet told.

### Telling customers
- Prepare an editable message giving the product, batch, sizes and that customer's jar count. It should ask them to stop selling the jars, set them aside and send them back to us, and explain that we refund returned jars once we have counted them in. Do not state a health risk or lab finding beyond what staff enter.
- Nothing goes out automatically when a recall starts. A person checks the list and wording, then sends. Use the messaging the system already has. If it has none, provide the wording and a phone list instead of adding a new outside service.
- Track each customer separately: not yet told, told (how, when, by whom), and confirmed they have received it. Staff can record a phone call. A failed send or missing contact details stays visibly "not yet told". Sending again must not accidentally message everyone twice.
- Keep the counts of customers not told and not confirmed prominent on the recall until both are zero.

### Returns and shop credits
- Let staff record jars counted in against the customer and the delivery they came from, in several consignments if needed. The count creates the credit, once per count.
- Use the price actually paid on that delivery, after discounts and with tax treated as the system already does. If the same shop paid different prices, credit each jar at its own delivery's price.
- Do not accept more jars than that customer had from the batch, less those already returned or credited.
- Use the system's existing credit or refund mechanism, including for unpaid invoices: the shop must end up not owing for returned jars, and must not be paid cash it never paid us.
- Returned jars never go straight into sellable stock.

### Beekeeper money
- Work out what we actually paid for the recalled batch, net of anything already recovered. For a blend, recover only for the batch that is the subject of the recall, not from the beekeepers of the other honey.
- If the batch has not been paid for, or only partly, hold the unpaid part while the recall is active and do not record it as a debt.
- At each later payout, deduct the smaller of the amount outstanding and half of that payout before recall deductions. The half is a total across all of that beekeeper's recalls; take the oldest first. Round so that the deduction never exceeds half.
- Show the deduction on the payout and its statement, with the batch and the balance left. Do not change payouts already made. Recalculating, retrying or cancelling a payout must not deduct twice or lose the balance.

### Lifting a recall
- Whoever can start a recall can lift it, with the second report number. If the first report's number is recorded, refuse the same number. Record who, when and the number.
- Stock held here becomes sellable again unless something else blocks it. Blends stay blocked while another ingredient batch is under recall. Jars returned by shops stay out of sale until someone deliberately puts them back.
- Release any held beekeeper payment, stop further deductions, and pay back what was already deducted for this recall with the next payout, shown as its own line.
- Credits for jars already counted in stand. Jars sent back because of the recall but counted in after the lift are still credited.
- Prepare an "all clear" message for the customers who were told, reviewed and sent in the same way.
- Keep the full history. Never delete a recall.

## Limits

- Do not redesign unrelated screens or refactor unrelated code. Ordinary sales, invoices and payouts for other batches must behave as before.
- Do not send real messages, move real money or alter live data while building or testing. Make data changes through the project's normal migrations, without losing existing records.

## Tests

Use the project's test setup and cover at least:

1. Tess's and Bryn's roles can each start a recall. Every sales path then refuses the batch, while other batches still sell.
2. A batch delivered to several shops, one of them twice and one easily missed (for example an unconfirmed delivery), gives the right customers and jar counts. Unnamed sales are shown separately.
3. Starting a recall, telling a shop and the shop confirming create no credit. Counting in 7 of 20 jars credits exactly 7 at the price paid. Submitting the count twice, or counting too many, does not over-credit.
4. We paid the beekeeper 500 for the batch. Later payouts of 400, 300 and 600 have 200, 150 and 150 deducted, leaving nothing outstanding. Two recalls for one beekeeper together never take more than half of a payout.
5. Lifting without a second report number fails for every role, including when the interface is bypassed. With one, the stock can be sold, deductions stop, and money already deducted is returned once.
6. A failed message leaves the shop shown as not told.

Run the full test suite, and walk through one recall from start to lift in the running application if you can.

## When you finish

Report briefly: what you built and where; what you tested and the results; any default you changed and why; and anything the existing data cannot trace, especially past sales with no batch recorded.
