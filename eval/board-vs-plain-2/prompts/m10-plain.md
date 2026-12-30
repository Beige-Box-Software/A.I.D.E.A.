# Let a member bring one companion on a trip

## Background

We run bus outings for our members, and this software handles the bookings. Many members would come out more if someone could come with them: a daughter, a neighbour, a helper. At present they turn up with someone unannounced and staff end up arguing at the kerb about whether there is a seat. We want to book one companion along with a member, so that the seat is kept, the driver knows who to expect, and the companion's contribution comes off the member's account.

I can't tell you how the code is laid out. Before changing anything, find how it handles: bookings and seat counting, fares and member accounts, cancelling a booking (including the late-cancellation rule), calling off a whole trip, and the printed driver's sheet. Follow the existing patterns, including for stored data, permissions and tests.

## What the person has asked for

1. **One companion per member booking.** Staff can book at most one companion with a member on a trip. A companion comes with a member's booking and can't be booked alone. They don't need to be a member.
2. **The seat is kept.** A companion takes a seat like anyone else. Everything that counts or limits seats must include companions: availability checks, seats-left figures, full-trip checks, lists and reports. A trip must never be overbooked because of a companion.
3. **The companion pays a flat £1 for the outing**, charged to the member's account. It is the same wherever the bus is going and whatever the member pays, including when the member pays a reduced fare or nothing. It is £1 for the whole outing, not £1 each way. Member discounts, surcharges and fare calculations don't apply to it, and the member's own fare doesn't change.
4. **The pound always goes back if the companion drops out**, however late, even that same morning. The late-cancellation rule that keeps a member's fare applies only to the member's own fare and must never keep the companion's £1.
5. **The printed driver's sheet shows who to expect.** It lists the companion by name, clearly as the companion of that member, and any passenger total on it includes them.
6. **We hold a phone number for the companion**, because staff ring companions themselves if a trip is called off. Staff must be able to see the names and numbers of the companions on a trip, including after it has been called off. Put this wherever they find members' numbers for that purpose today. Don't add automatic calls or messages to companions.

## How the cases should work

- **Companion drops out, member still comes:** staff can remove just the companion. The seat is freed, the £1 is refunded, and the member's booking and fare are untouched.
- **Member cancels:** the companion's booking is cancelled too. Both seats are freed and the £1 is refunded in full. The member's own fare follows the existing rules, so a late cancellation keeps the fare but still returns the £1.
- **We call the trip off:** the £1 is refunded. The member's fare is treated as it is today.
- **Refunds** return the amount actually charged to the account it came from, and happen only once, even if the companion is removed first and the member or trip is cancelled afterwards.

## Choices left to our judgement

The person had no strong view on these. Build them as below, and mention them in your summary so they can be changed.

- Every companion pays the £1. There is no free-carer exemption.
- Name and phone number are both required to book a companion; no "name to follow" bookings. Don't collect relationship, mobility or other details.
- A companion can be added when the member is booked, or later to an existing booking while there is a seat free and the booking can still be changed. Staff can correct the name or number without any new charge.
- If a member and companion are booked together and there aren't seats for both, don't save half the booking. Say that there aren't enough seats, so staff can choose to book the member alone. If adding a companion later fails, the existing booking stays as it was.
- Take the £1 at the same point the member's fare is taken. If a companion is added after that point, take it straight away. If the £1 hasn't yet been taken when the companion drops out, just make sure it never is.
- If the account doesn't have enough in it, do whatever the software already does for a member's fare, checked against the full amount due (fare plus £1 when booked together). Don't invent a new credit rule.
- Show the £1 and its refund on the member's account as their own entries, separate from the fare and recognisable as the companion's.
- Leave the companion's phone number off the driver's sheet unless the sheet already prints members' numbers, since it is the office that makes the calls.

If the software has features not mentioned here that a companion affects, such as a waiting list, moving a booking to another trip or copying bookings, keep the rules above true there with the smallest sensible change, and tell us what you did. In particular, no route may lose a companion silently, overfill a bus, or charge or refund the £1 twice.

## Limits

- Existing bookings, balances and past records must keep working unchanged, as bookings with no companion. If stored data needs a new structure, use the project's normal migration method.
- Behaviour for members without a companion must stay the same, including the late-cancellation rule.
- Don't add companion logins, companion accounts, more than one companion, or unrelated tidying up.

## Checks

Add automated tests in the project's existing style, and run them with the full existing suite. Cover at least:

- Booking a member with a companion uses two seats and charges the member's normal fare plus £1, including for members on different fares and trips to different places.
- With one seat left, a member plus companion is refused with nothing saved or charged; the member alone can be booked.
- Adding a companion later works when there is a seat and is refused when the trip is full.
- A second companion, or one without a name or phone number, is refused.
- Removing a companion on the morning of the trip refunds £1, frees one seat and leaves the member's booking and fare alone.
- A member's late cancellation keeps their fare, refunds the £1 and frees both seats.
- Calling off a trip refunds the £1 once, does not refund a companion already removed, and still leaves the companion's name and number visible to staff.
- An account without enough in it is handled by the existing rule, on the full amount due.
- The driver's sheet shows the companion with their member and counts them, and no longer shows a companion who has been removed.
- Bookings without a companion behave as before.

Also produce a driver's sheet for a trip with companions and check that it is readable when printed.

When finished, summarise in plain language what changed, how staff use it, which of the judgement choices above you applied, anything you had to decide yourself, and anything you couldn't check.
