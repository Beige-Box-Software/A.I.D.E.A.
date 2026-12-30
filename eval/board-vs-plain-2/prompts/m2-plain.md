# Close the museum for a day or part of a day, and take a closure back

This software runs a museum's volunteer rota. Three times this winter the museum shut at short notice. Each time somebody crossed people off the rota by hand, and a volunteer still turned up to a locked door. Add a way to close the museum, with a reason, that deals with the rota, tells the person closing whom to ring, gets hours and expenses right, and can be taken back.

I have not seen the code. Before changing anything, find out how it handles: shifts and sign-ups (every route onto a shift), signing in and out, recorded hours, travel and lunch money, permissions and who holds keys, volunteers' phone numbers, and everything that sends email or posts to the noticeboard. Follow the existing conventions and reuse what is there.

## What it must do

### Closing
- Someone can close the museum for a whole day, or from a given time to the end of a day, today or in the future. A reason is required. For today, allow a time that has already passed, as the closure may be entered shortly after the doors shut.
- Anybody who holds keys can do this themselves, and so can the office. Volunteers without keys cannot. The same people can take a closure back. Enforce this on the server, not just by hiding buttons. If the software does not record who holds keys, add that in the simplest way that fits, editable only by the office.
- Before confirming, show which shifts and people will be affected.
- Record the reason, who closed, and when. The rota shows the closed time and the reason.

### The rota
- Shifts entirely within the closed time come off: nobody is on them any more. Keep a record of who was on them, because the ring list, hours and expenses need it.
- A shift that runs across the closing time is cut short: its people stay on until the closing time. For example, 11am to 3pm with a 1pm closure becomes 11am to 1pm.
- Nobody can be put on a shift in the closed time by any route: volunteers signing up, the office adding someone, swaps, waiting lists, repeating or generated shifts, imports, or whatever else exists. This includes shifts created after the closure. Check it when the sign-up is saved, so that a page opened before the closure cannot get round it. Time before a part-day closure stays bookable as usual.

### Telling people
- The museum rings everybody. As soon as the closure is made, show whoever made it a list of everyone affected, with name, phone number, shift, and whether they are off altogether or finishing early. Mark anyone already signed in. List each person once, even if they had several shifts.
- Someone with no number on file must still appear, clearly marked as having none.
- The list can be reopened later from the closure, including after it has been taken back. Only people allowed to close the museum can see it. Do not otherwise widen access to phone numbers.
- **Nothing about a closure, or about taking one back, goes out by email or onto the noticeboard.** Look for existing automatic messages that this change would set off, such as "you have been removed from a shift", "shift changed", cancellation notices, digests and noticeboard posts, and stop them for these changes. Reminders for shifts that have come off must not go out either. Those messages must carry on working for ordinary rota changes.

### Hours
- Anyone who had signed in and was still here when the museum shut gets the **whole of their original shift** counted in their hours, as if they had stayed to the end. Judge this at the closing time, not when the closure was entered. Signing out at or after the closing time does not reduce it.
- Anyone who signed out before the closing time gets their hours by the normal rules. Anyone who never signed in gets no hours because of the closure.

### Travel and lunch money
For everyone who was on the rota for any of the time the museum is shut, whether or not they had come in:
- **Closure decided on the day or the day before:** travel is paid, lunch money is not.
- **Decided earlier than that:** neither is paid for the lost shift.

"Decided" means when the closure was entered, compared by calendar date in the museum's local time, not as a 24-hour period. A closure entered at any time on Monday for Tuesday counts as the day before. Do not pay travel twice where the existing rules would pay it once.

Where someone was given more notice but worked the shortened part of a shift, apply the ordinary expense rules to the part they worked.

### Taking a closure back
- The closed time opens again and its shifts come back **empty**. Do not put the previous people back on, because they will have made other plans. They can sign up again like anyone else.
- For a shift that was cut short, the people on it keep the shortened shift, and only the remaining time comes back as an empty place to fill.
- Shifts or parts of shifts already over do not come back as places to fill.
- The returned shifts appear as needing volunteers wherever unfilled shifts normally appear in the software, but do not send or post an appeal because of the reopening.
- Keep the record of the closure and when, and by whom, it was taken back. The museum can be closed again for the same day, and people who have signed up since are then handled as above.

## Decisions to report back
I have not been told the answer to these. Use the default given, keep it easy to change, and mention it in your summary:
- If a short-notice closure is taken back, people who lost their shift keep their travel money, but only one travel payment if they sign up again for that day. If the closure is taken back before its closing time arrives, nobody gets full-shift hours from it.
- Someone who came in and worked before a short-notice part-day closure gets travel but no lunch money, following the rule above literally.

## Limits
- Do not add email, text or noticeboard messages of any kind.
- Keep to the rota and its hours and expenses. Do not change visitor bookings, opening hours or anything else unless the rota depends on it; mention any connection you find.
- Existing shifts, hours and expense records must be unaffected by any data migration.

## Checking it
Add tests in the project's existing style and run the full test suite. Cover at least:
1. A whole-day closure and a 1pm closure, with shifts before, across and after 1pm.
2. Key holder without an office role allowed; office allowed; volunteer without keys refused on a direct request, for closing, taking back and viewing the ring list.
3. Every route onto a shift refused during a closure, including a shift created afterwards, and allowed again once it is taken back.
4. Ring list: complete, no duplicates, and including someone with no phone number.
5. No email or noticeboard post from closing or taking back, and no reminder for a shift that came off; ordinary rota changes still send theirs.
6. Hours for an 11am to 3pm shift with a 1pm closure: still here at 1pm (4 hours), signed out at noon (normal rules), never signed in (none).
7. Expenses for a closure entered on the day, late the day before, and two days before.
8. Taking back: shifts empty, previous people not restored, cut-short shifts as described, finished shifts not reopened, and closing again works.

Then go through closing and taking back in the running software, if you can run it. Finish with a short summary in plain English for a non-technical reader: what changed, how to use it, the decisions above and any others you made, and anything you could not check.
