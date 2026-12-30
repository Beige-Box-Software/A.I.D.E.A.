# Let staff change the leaving date of a dog that is already staying

This is the booking software of a boarding kennels, already in daily use. Once a dog has been checked in, its leaving date can't be changed. Owners often ring mid-stay to extend or to collect early, so the new date goes on a whiteboard while the software keeps the old one. Last month nine extra nights went uncharged because of this.

Make the leaving date of a dog currently staying changeable, to later or earlier, with the charge and kennel availability following from it.

Before editing, read how the code handles bookings, check-in and check-out, kennel allocation (including size and any sharing rules), pricing, and payments or invoices. Find everything that reads the leaving date or number of nights. Reuse the existing availability, size and pricing logic and the existing conventions.

## Behaviour

**Changing the date**
- Staff can do this from wherever they already view or manage a dog that is in. The new date then shows everywhere the software uses the leaving date.
- It must also work when the recorded leaving date has already passed and the dog is still here. The nights since the old date are then extra nights like any others.
- Reject a leaving date earlier than today, or one that breaks the existing rules for a valid stay. Rules for dogs not yet arrived or already gone stay as they are.

**Later date: charge**
- Add the extra nights to what the owner owes, at the price per night that stay was booked at, even if prices have changed since. If the booked rate isn't stored, find how to derive it reliably from the booking; don't silently use today's price.
- If the stay is already paid or invoiced, the extra nights must still show as owed. Don't lose or overwrite recorded payments, and follow the existing approach to issued invoices.

**Later date: kennel already booked by another dog**
- The dog that is here stays in its kennel. Move the booking still to come to another kennel that is free for that booking's whole stay and big enough for that dog under the existing size rules.
- If several upcoming bookings are in the way, each needs a new kennel, and they must not clash with each other.
- A moved booking keeps its dates, price and other details. Never move a dog that has already arrived.
- If any booking in the way can't be moved, refuse the whole change: date, charge and all kennel allocations stay as they were. Tell staff which booking is the obstacle.
- When a move happens, tell staff which booking moved, and from which kennel to which.

**Earlier date**
- The owner still pays the full original booking: no reduction, refund or credit.
- The kennel can be booked again from the new leaving date, under the same same-day changeover rule used for any other booking.

**Repeated changes**
- Never charge for the same night twice. If a stay booked for 10 nights is cut to 7 and then extended to 9, nothing more is owed; extended to 12, two extra nights are owed.
- Shortening never lowers the charge, including for extension nights already added.
- This means nights charged can differ from nights stayed. Check that check-out, invoices, totals and reports don't recalculate the charge from the shortened dates.

The date, charge and any kennel moves must be saved together or not at all.

## Limits
- Leave when and how people pay as it is. The owner of the business has no strong view on it, so don't add deposits, payment steps or refunds.
- Don't add owner notifications, early-leaving fees or a general kennel-moving feature.
- Existing bookings and charges must stay correct. If stored data has to change, include a safe migration for existing records, including dogs staying now.

## Checks
Add tests in the project's existing style and run the full suite. Cover:
- extending with the kennel free, after the standard price has changed, and on a stay already paid
- extending a stay whose leaving date has passed
- extending where one, and where several, upcoming bookings must move; only a big enough kennel that is free for the whole booking is chosen
- refusing when a booking can't be moved, with nothing changed
- leaving early: charge unchanged through check-out, and the kennel bookable from the new date but not before
- the shorten-then-extend examples above

Also try both directions through the actual screen, if you can run the app.

When finished, report briefly what changed, what you tested, anything you couldn't verify, and any assumptions. Specifically mention that shortening an extension keeps the added nights on the bill, so the owner of the business can say if they want mistaken extensions handled differently.
