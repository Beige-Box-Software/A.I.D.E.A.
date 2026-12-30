# Add village vaccination rounds

## Background

This is software a veterinary practice already uses. In spring and autumn the user and her colleague Tom drive round the villages vaccinating, and that work is still done on paper beside the program. She wants to plan a round in the program, have the owners told, enter the whole round afterwards in one go, and charge one call-out fee shared between the farms on it.

This prompt was written without sight of the code. Before changing anything, find how the program now handles: owners/farms and their addresses and phone numbers, animals and their status, vaccinations and due dates, reminders, call-out fees, invoicing and rounding, tax, users/vets, and stored-data changes. Build on what is there and follow its conventions, wording and interface style. "Farm" below means whatever the program uses for the one party or yard that is visited and billed; if owner and yard are separate things in the code, choose the one that bills correctly and say which you chose.

## What she asked for (fixed)

1. **Plan a round** from a day and a village. The program gathers the animals in that village that are due.
2. **Due** means due on or before the day of the round, however long overdue, plus anything falling due up to and including eight weeks (56 days) after the day of the round. Count from the round's day, not from today.
3. **Owners are told** that the practice is coming.
4. **Calling a round off**: the farms are rung, not sent a card, because a card takes three days. On calling it off, the program shows a list of all the farms on the round with their phone numbers. It sends no cancellation card.
5. **Enter the whole round in one go** afterwards, not animal by animal.
6. **One call-out fee per round**, shared equally between the farms on it: per farm, not per animal. A farm that was visited with nobody there still pays its share, gets no vaccination recorded or charged, and does not make the others' shares go up.

## Details she left to judgement (defaults)

She said she has no strong view on some of these, and was not asked about the others. Use these defaults unless the existing code clearly points to something better; mention any departure.

**Planning**
- Use the program's existing due-date rules and leave out animals it treats as dead, gone or inactive. If an animal has several vaccinations due in the window, include them all.
- Show the proposed list grouped by farm, with what is due and when. She can add or drop animals before the owners are told. Planning alone sends nothing.
- Match the village using the address data that exists. If it is free text, tolerate differences in case and surrounding spaces, and do not silently guess at other spellings.
- Do not put an animal's same due vaccination on two open rounds; show that it is already planned.

**Telling owners**
- A separate, explicit action sends the notices, through the route existing reminders use. One notice per farm, naming the day and its animals. Record that it was sent, and do not send it twice if the action is repeated.
- If notices go by card and the round is less than three days away, warn her and show phone numbers instead of relying on the card.
- List farms that cannot be reached by that route, with a phone number if there is one, so they can be rung. They stay on the round.
- Avoid an ordinary reminder also going out for a vaccination already covered by a round's notice, if the reminder code allows this cleanly. If the round is called off, or the animal is not vaccinated, it goes back to being due and to normal reminders.

**Moving or calling off**
- The call-off list includes every farm on the round. A farm with no phone number still appears, clearly marked. The list can be opened again later.
- If the day changes after owners were told, show the same phone list and send no new card automatically. Recalculate what is due for the new day and show her the differences rather than silently changing the round.
- A called-off round creates no vaccinations and no charges.

**Entering the round**
- One screen for the whole round, prefilled as "vaccinated" with the planned vaccines. Vaccine, batch number, date and vet (her or Tom) can be set once for the round and changed for any animal.
- Per animal: vaccinated or not, and if not, a reason (nobody there, ill, other) with an optional note. A whole farm can be marked "nobody there" at once.
- She can add an unplanned animal, including one from a farm not on the plan. That farm then counts as on the round.
- If a farm was taken off before the day, or was never driven to, she can remove it from the round, and it pays no share. Keep this clearly distinct from "nobody there", which pays.
- Save all or nothing. If something is invalid, save nothing, keep what she typed, and point to the entry. Saving twice must not duplicate vaccinations or charges.
- Each vaccination must have the same effects as one entered singly today (next due date, history, charge for the vaccine, stock, certificates, whatever exists). Reuse that code.

**Call-out fee**
- Use the program's existing call-out fee amount, applied once for the round, and charge the shares when the round is entered. No farm on the round gets a separate full call-out fee for the same visit.
- Divide by all farms on the round, including those where nobody was there. Shares must add up exactly to the fee; where it does not divide evenly, shares differ by no more than the smallest currency unit. Follow the existing tax and invoice handling.
- Show the farms and shares before the round is saved.

## Limits

- Single-animal vaccination, ordinary reminders and ordinary call-out fees outside rounds must work as before. Existing data must be kept; any stored-data change must be safe for the live installation.
- Do not add route planning, maps, new messaging services or owner replies.
- Do not send real messages while developing or testing.

## Check your work

Add tests in the project's existing style and run the full suite. Cover at least:
- due before the day, on the day, exactly 56 days after (included) and 57 days after (excluded); wrong village; inactive animal;
- notices: nothing sent on planning, one per farm, no duplicates, farm with no address;
- call-off: every farm listed, including one with no phone; no card sent; no charges;
- a round with one farm where nobody was there: it pays its share, has no vaccination, and the other shares are the same as if it had been at home;
- several animals on one farm still make one share; a fee that does not divide evenly adds up exactly; an added farm and a removed farm change the split;
- a failed save leaves nothing behind; a repeated save duplicates nothing;
- a vaccination entered through a round has the same results as one entered singly.

Then walk through plan, tell, enter and call off in the running program if you can.

Finish with a short summary in plain language for the user: how to use rounds, which defaults you chose or changed, and anything you could not verify. If the code makes one of the fixed points impossible or contradictory, say so rather than quietly doing something else.
