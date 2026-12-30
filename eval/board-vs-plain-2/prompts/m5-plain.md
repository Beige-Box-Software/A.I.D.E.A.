# Let agencies book a parcel ahead, with the food set aside

## Background

This is the software a food bank uses at its counter. Today a parcel is only made up once somebody is standing there, so on busy days the queue is long and popular food runs out by the afternoon. We want agencies to ring and book a parcel for one of their families on a later open day, with the food kept for that family. On the day the desk sees who is due and hands the parcel over with one click. If the family doesn't come, the food goes back.

I have not seen the code, so nothing below assumes names or structure. Before changing anything, find out how the software handles: walk-in parcels from start to finish; stock, and every place it is read or changed; parcel contents and family size; agencies, families, and any vouchers, referrals or limits; user roles; open days and closing times; dates and time zone; scheduled jobs, if any; and reports. Reuse those mechanisms and follow the project's conventions. Where the code contradicts a default below, keep the intent and tell me what you did.

Items marked **(default)** are judgement calls the food bank left open. Build them as written and list them in your summary so they can be changed.

## What it should do

### Taking a booking
- Only a coordinator may take a booking. Enforce this on the server as well as in the screens. Use the existing coordinator role if there is one; if not, add it through the existing role mechanism and say who needs to be given it.
- The coordinator records the agency, the family, the day and the parcel contents. Agencies ring in; they do not use the software themselves.
- The day must be a later day on which the food bank is open. Refuse today, past days and closed days with a clear message.
- Contents start from whatever a walk-in parcel for that family would contain, and the coordinator can adjust them. **(default)**
- No maximum per day and no limit on how far ahead, but show how many bookings the chosen day already has, so the coordinator can keep an eye on numbers. **(default)**

### Setting food aside
- Food set aside is still physically in stock but is not available to walk-ins or other bookings. Every place that offers, checks or takes stock must respect this, not only the main parcel screen. Stock leaves the total once, at handover.
- **Never refuse a booking or alter its contents because stock is short.** Set aside what there is, and record the rest as still needed.
- Show coordinators what is still needed, by item, quantity and booked day, so they can buy it.
- When stock becomes free (a delivery, a purchase, food released from another booking), it goes to outstanding shortfalls first, earliest booked day first, before walk-ins can have it. Do not take food already set aside for one booking to fill another. **(default)**
- If stock is tracked by batch or use-by date, do not set aside food that will be out of date before the last day the parcel can be collected. **(default)**
- If set-aside food is written off or a stock count is corrected downwards, the affected booking shows a shortfall again. Nothing goes negative. **(default)**
- Two people acting at once must not be able to commit the same food twice.

### On the day
- Give the desk a list of who is due today, plus those who missed the previous open day and whose parcel is still held, clearly marked as such. Show the family, agency, contents and anything missing.
- Anyone who can hand out a walk-in parcel can hand over a booked one, with one click and no retyping. It must produce the same parcel record, stock movement and report figures as a walk-in, dated the day it is actually collected and linked to the booking.
- A double click or two desks clicking together must hand over only one parcel and deduct stock once.
- If items are still missing, show that before the click. The click hands over and records only what is actually set aside; it must not record food that was not given. **(default)**
- The desk can optionally change the contents before handing over, for example for a swap or a different family size. Extra items come only from stock that is not set aside for others, and items taken out go back. **(default)**

### Missed days
- A family that misses its day can still collect until closing on the **next day the food bank is open**. The food stays set aside until then, and only after that goes back. Example: if it opens Mondays and Wednesdays, a parcel booked for Monday is held until closing on Wednesday, and one booked for Wednesday until closing on the following Monday.
- Use the real opening calendar, including one-off closures, and the food bank's local time. If no closing time is stored, use the end of that day. **(default)**
- Release must happen without anyone remembering to do it, and exactly once. After the cut-off the food must be available even if a scheduled job runs late or fails.
- Keep the booking on record as not collected. It can no longer be handed over; if the family comes later they are treated as a walk-in.

### Moving and cancelling
- A booking can be moved to another later open day **once**. After that it can only be kept or cancelled; enforce this on the server and explain it on screen.
- Moving keeps the same booking and its set-aside food. The new day has the same next-open-day hold if missed.
- A missed booking that is still held can be moved if it has not been moved before. **(default)**
- Cancelling is possible at any time before handover or release, and frees the food immediately.
- Moving and cancelling are for coordinators only, like taking a booking. **(default)**
- If a booked day is later marked closed, do not cancel the booking or lose its food: flag it to the coordinator, and hold it until closing on the next open day. A move forced by the closure does not use up the one allowed move. **(default)**

### Existing rules on who can have a parcel
All **(default)**:
- Do not invent new eligibility rules. Apply the ones the software already has (vouchers, referrals, limits per period) when the booking is taken, judged for the booked day, and again at handover, because the family may have had a parcel in between. Block, warn or allow overrides exactly as a walk-in does today.
- A parcel counts towards a limit once, when collected. Cancelled and uncollected bookings do not count.
- An open booking should be taken into account when another booking or a walk-in is made for the same family, so they don't get two by accident: show it to the user. A voucher, if used, is tied to the open booking, spent at handover, and freed on cancellation or release.

## Keep out of scope
- Walk-ins work as they do now, except that they cannot take set-aside food.
- No agency login or online booking, no text or email reminders, no purchasing system, no unrelated refactoring.
- Existing data must survive any database change, following the project's migration practice.

## Checks
Add automated tests in the project's style, with a controllable clock, covering at least:
1. With 10 of an item and 4 set aside, walk-ins can take at most 6; handing over the booking leaves total stock reduced by 4, once.
2. A booking needing 5 with 2 free is accepted, sets aside 2 and shows 3 needed; a delivery of 10 covers the 3 and leaves 7 free.
3. Non-coordinators cannot take a booking, including by calling the server directly; ordinary desk staff can hand one over.
4. Today, past and closed days are refused.
5. A missed parcel is collectable and still set aside just before closing on the next open day, and released just after, including across a closure and with the scheduled job (if any) not having run.
6. A first move works and keeps the food; a second is refused; cancelling still works afterwards and frees the food.
7. Repeated or simultaneous handovers give one parcel; simultaneous bookings and walk-ins cannot commit the same food twice.
8. Handing over a parcel with a shortfall records only what was given.
9. Existing eligibility rules are applied at booking and at handover, and an uncollected booking does not count towards a limit.
10. Existing walk-in behaviour and reports still pass.

Run the full test suite, and go through the flow in the running application: book, see it on the due list, hand over in one click.

Finish with a short summary in plain language: what changed, the defaults you applied, where the code led you to do something different, anything needed before going live (migration, scheduled job, roles to assign), and anything you could not verify.
