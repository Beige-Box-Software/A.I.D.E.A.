# Add a £100 damage deposit to private party bookings

This is the booking software for a community hall, already in use. A party recently left the Main Hall with a broken window and beer in the piano, and the committee had nothing to hold against it. From now on every new private party booking must carry a £100 damage deposit. The committee needs to see who has paid, and afterwards to give the deposit back or keep some or all of it.

Read the code first: how bookings are made, classified, cancelled and checked for clashes, how charges, bills and payments are recorded, what messages hirers get, who can do what, and whether anything runs on a schedule. Build on what is there, follow its conventions, and keep the change to what this needs.

People involved: hirers mostly pay by bank transfer, with some cash and the odd cheque. Colin, the treasurer, writes up the money. Dot, the caretaker, looks round the room afterwards. Use their roles, not their names, in the software.

## What the committee has decided

1. **Who pays.** Every private party, in any room. Not the weekly regulars (yoga, Brownies, toddler group, karate and the like).
2. **When it starts.** Only bookings made after this change goes live. Parties already in the book stay exactly as they are: no deposit, no deadline, no automatic cancellation, even if they are edited later.
3. **Asking.** The £100 is asked for when the booking is made.
4. **Paying.** The treasurer records that the deposit has been received. No online payment is wanted.
5. **Deadline.** If the deposit has not reached the hall by seven days before the party, the booking is off and the room is free for someone else. Nobody chases.
6. **Hirer cancels.** With 14 days or more to go, the whole deposit goes back. With less than 14 days to go, the hall keeps all of it.
7. **After the party.** Nothing goes back until the caretaker has looked round and recorded that the room is all right. If there is damage, some or all of the deposit can be kept for it.

## How to fill in the rest

The committee left the first three to our judgement. The others are my reading of cases they did not mention. If the existing code clearly points to a better answer, take it and say so.

- **Spotting a party.** Use an existing booking type or category if it reliably identifies private parties. Otherwise add an explicit choice that whoever makes the booking must answer. Do not guess from the title or the hirer's name.
- **Committee members' own parties** pay like anyone else's. So does a one-off private party held by a regular hirer.
- **Where it is asked for.** Put it on the same bill or confirmation as the hire charge if there is one, as its own line labelled as a refundable damage deposit. State the amount, the date it must arrive by, that the booking lapses otherwise, and the 14-day cancellation rule. Keep it separate from hire charges in the records: it is money held, not income, so it must not inflate hire totals or be taxed or discounted with them. Paying the hire charge must not mark the deposit paid, or the reverse.
- **Counting days.** Use calendar dates in the hall's local time. A deposit received on the date exactly seven days before the party is in time; the booking lapses once that date has passed. Cancelling exactly 14 days before gets a full refund; 13 days before does not. If the party is moved, the dates follow the new date.
- **Date received, not date typed in.** Record the date the money arrived and how it was paid, since the treasurer may write it up later. If an on-time payment is entered after the booking has lapsed, reinstate the booking if the room is still free; if it has been taken, do not double-book, tell the user, and leave the deposit due back in full.
- **Money arriving late.** It does not revive a lapsed booking, and is due back in full.
- **Part payment.** A deposit counts as paid only when the full £100 is in. If a booking lapses with part paid, that part is due back.
- **Bookings made with seven days or fewer to go.** The normal deadline is no use here. Allow the booking, make the deposit due immediately, show it prominently as unpaid, and do not lapse it automatically.
- **Hall cancels.** The deposit goes back in full whatever the date.
- **Cancelled or lapsed bookings** need no caretaker check before a refund, because no party took place. An unpaid deposit on a cancelled booking is simply no longer due; do not create a debt.
- **Damage.** The caretaker records either that the room is all right or that there is a problem, with a note. If it is all right, the full deposit is due back. If there is a problem, the treasurer records how much is kept, from more than £0 up to £100, with a reason, and the rest is due back. Billing for damage beyond £100 is out of scope.
- **Returned means returned.** Deciding that money is due back is separate from sending it. The treasurer records the actual return, with date and method. The software does not move money.

## What people need to be able to see and do

- On each party booking: whether the deposit is unpaid (and its deadline), held, awaiting the caretaker's check, due back, returned, or kept in part or full, with amounts, dates and reasons.
- One list of party deposits, showing at a glance who has paid and who has not, and which are awaiting a check or due back. Extend an existing bookings or payments list if one suits.
- Lapsing must happen without anyone remembering to do it, and a lapsed booking must stop blocking the room in every place availability is checked. Use the existing scheduler if there is one; otherwise work it out when bookings are read or availability is checked. Keep the lapsed booking on record, visibly marked as lapsed for non-payment, not deleted. Treat its hire charge the way existing cancellations do.
- If the software already has roles, let the treasurer record money and the caretaker record the check, along with whoever has full access. If it has no roles, do not build a permissions system.
- Refuse a return or a damage deduction before the caretaker's check on a party that went ahead. Enforce this wherever the rule lives, not only by hiding a button.

## Existing data and tests

Any data change must leave existing bookings intact and mark or otherwise recognise them as exempt. Do not run anything against live data.

Add tests in the project's existing style covering at least:
- a new party in a room other than the Main Hall gets a £100 deposit; a weekly class does not; an existing party does not and never lapses
- received exactly seven days before is in time; unpaid the day after that lapses and the room can be booked again
- on-time money entered late, both with the room still free and with it taken
- cancelling at 14 and at 13 days, paid and unpaid
- a booking made at short notice does not lapse at once
- no return before the caretaker's check; full return; part kept; attempts to keep more than £100 refused
- hire charge totals are unchanged by the deposit

Run the full test suite, and try the whole journey in the running app if you can: book, pay, check, return.

## When you finish

Report briefly, in plain English for the committee chair: what changed and where to find it, how a party is identified, anything needed to put it live, and what you tested. List the judgement calls you made, pointing out in particular how short-notice bookings are handled, since the committee has not decided that. Say plainly if anything is unfinished or untested.
