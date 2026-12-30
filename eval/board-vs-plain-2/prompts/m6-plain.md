# Let visitors be logged in a boat, charged for and listed

This is a change to our rowing club's existing software, which has a logbook of outings and bills for members. The logbook only accepts members in seats, so when a member brings a friend, or somebody thinking of joining, nothing is recorded and nobody pays.

Before changing anything, read how the code handles outings and seats, abandoned outings, roles and permissions, member bills and charges (including when a bill becomes final), and migrations and tests. Build on what is there and follow its conventions. I wrote this without seeing the code, so where a name here differs from yours, match on meaning.

## What the club has asked for

1. When an outing is logged, a visitor can be put in a seat, with their name and a phone number in case something goes wrong. Both are required.
2. Only the captain or a coach may put a visitor in a boat.
3. A visitor's first time out is free. Each outing from the second onwards costs £12, on the bill of the member who brought them.
4. Nobody can go out as a visitor more than three times in a calendar year. A fourth must be turned down, with a message saying why, and nothing saved or charged.
5. If an outing with a visitor is abandoned, any £12 due for it is still owed, because a coach has given up the morning either way.
6. The person asking wants a list of visitors with how many times each has been out, to know who to talk to about joining. Each visitor's outings must be counted together.

## How to fill in the rest

The club left these to our judgement or did not mention them. Follow them unless the existing code gives a strong reason not to, and say so if it does.

**Visitors**
- Keep one record per visitor, separate from members: a visitor must not become a member, get a login or bill, or appear in member lists.
- When logging, let the captain or coach search past visitors and pick one, or add a new one. If a new entry's phone number matches an existing visitor (ignoring spaces and punctuation, and treating +44 and a leading 0 as the same), offer that visitor, but do not merge automatically: two people may share a phone.
- The same visitor cannot take two seats in one outing.
- Existing rules about which seats need a qualified or particular member still apply; a visitor does not satisfy them.

**The member who brought them**
- Every visitor seat must name one current member as the person who brought them. They need not be in the boat, or on the outing at all.

**Free outing, charges and limit**
- "First time out" means first ever, not first each year. The limit of three includes the free outing and resets on 1 January. Use the date of the outing, not the date it was entered.
- An abandoned outing counts like any other: it can use up the free first outing, and it counts towards the three.
- Show the person logging whether the outing will be free or £12, and to whom it will be billed, before they save.
- The bill line should identify the visitor and the outing date. Keep the £12 in one place, following how other prices are held, and do not change past charges if the price later changes.
- Saving the outing and its charge must succeed or fail together, and saving or editing twice must not charge twice.

**Corrections**
- Deleting an outing logged by mistake, or removing its visitor, removes the charge and stops it counting. This is different from abandoning it, which keeps both. If the software has no way to mark an outing abandoned, add the smallest one that fits and tell me.
- Changing the member who brought the visitor moves the charge to the new member. Changing the visitor or date reapplies the free-first and three-a-year rules.
- Corrections and late entries can change which outing was a visitor's first. Rework that visitor's other charges so that exactly their earliest remaining outing is free. For outings on the same day, use start time, then order of entry.
- Never alter a bill that has been sent or paid. Put a credit or extra charge on the relevant member's next bill, using the existing adjustment mechanism if there is one.

**Who can do and see what**
- Enforce permissions on the server as well as in the screens. Everyone else logs member-only outings as they do now. If they can edit an outing that has a visitor, they must not be able to add, change or remove the visitor or who brought them, or delete the outing.
- Phone numbers are visible only to the captain, coaches and whoever may see the visitor list. Others who can view an outing see the visitor's name but not the number. Check that other routes, such as exports and APIs, do not leak it.
- The visitor list is for the person who asked, whose role I do not know. Do not open it to all members or, by default, to coaches. Restrict it to the narrowest existing administrator role or permission, make it easy to change, and tell me which you chose.

**The visitor list**
- Show name, phone number, total times out, times out this calendar year, date of the last outing and who brought them last. Sort by total times out, highest first. Include abandoned outings in the counts, but show how many were abandoned.

## Keep unchanged

Member-only outings, existing bills and past records must behave as before. Check anything that assumes every seat holds a member, such as statistics, mileage, crew lists, exports and notifications: it must cope with a visitor and not credit their outing to a member. Do not add online payment, messages to visitors or a joining process.

## Tests

Add automated tests in the project's usual style, covering at least:
- first outing free; second and third £12 each to the right member; fourth in the year refused with nothing saved; a visitor with three last year can go out again in January and pays £12
- abandoned outing still charged and counted; deleted outing not
- a visitor whose member is not in the boat
- an ordinary member refused when adding a visitor by direct request, and unable to see phone numbers or the list
- changing the member before and after the bill is sent; deleting a visitor's first outing so that the next becomes free
- saving an edit twice does not duplicate a charge
- a returning visitor counted as one person in the list
- a member-only outing working as before

Run the full test suite, and try the logging screen, a member's bill and the visitor list in the running software if you can.

## When you finish

Report briefly what changed, any migration to run, what you tested and anything you could not. List for the club to confirm: who can see the visitor list, that an abandoned outing uses up the free first outing and counts towards the three, and any other choice you made that affects money or access.
