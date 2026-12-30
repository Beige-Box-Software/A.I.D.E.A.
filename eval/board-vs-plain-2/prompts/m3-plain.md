# Add a leak allowance to the water billing software

## Why

Every year one or two members get a very large bill because a pipe burst underground unnoticed. Today the office works out a reduction by hand and enters it as a correction. A year later nobody can tell how the amount was reached. We want a proper leak allowance: staff point at the bill, the program works out normal use from earlier bills and calculates the reduction, a second person agrees, and the member sees "Leak allowance" on their statement.

The people involved: Ilse records leaks. Tomas and the manager who asked for this change are the two who may agree to them. Tomas pays refunds on Fridays.

## Before you change anything

I have not seen the code, so nothing here describes how it is built. Read how it handles tariffs, bills, estimated readings, corrections, payments, balances, refunds, statements, the quarterly report, and users and permissions. Follow its conventions and reuse what exists. In particular, trace every place a correction affects (balances, statements, totals, reminders, exports, reports): an allowance must be counted once in each place where it affects money.

Items marked **[default]** are choices the requester left to our judgement. Build them as written unless the code makes one unworkable, and list them in your final summary. The other rules are the requester's own: do not change them.

## The calculation

For the selected bill:

1. Normal use = expected m³ for that bill's period, worked out from earlier bills (below).
2. Extra use = billed m³ − normal use.
3. Reduced water charge = normal use priced through the tariff as usual + extra use × the cheapest per-m³ water rate in that tariff.
4. Allowance = water usage charge actually billed − reduced water charge.

Use the tariff that applied to that bill, not today's, and the software's existing pricing and rounding.

Example with made-up rates: first 30 m³ at 1.00, next 30 at 2.00, the rest at 3.00. Billed use 140, normal use 40.
- Billed: 30 + 60 + 240 = 330.00
- Reduced: normal 30 + 20 = 50.00, plus extra 100 × 1.00 = 100.00, total 150.00
- Allowance: 180.00

If there is no extra use, or the result is zero or less, say so and do not create an allowance.

**Normal use [default]**
- Use average daily use, multiplied by the days in the leak bill's period, so bills of different lengths compare fairly.
- Take it from the bill or bills for the same period one year earlier, because garden use is seasonal. If there is no usable one, use all usable bills from the 12 months before the leak bill, provided they cover at least 180 days.
- A bill is not usable if its use rests on an estimated reading at either end, if it had a leak allowance that still stands, or if it belongs to a previous occupant.
- If there is not enough usable history, say why, and let the person recording the leak enter normal use with a required written reason. Mark it clearly as entered by hand wherever the calculation is shown. The rest of the calculation is unchanged.

**Other choices [default]**
- No upper limit on the amount.
- Nobody can overwrite the calculated amount. If it looks wrong, the approver rejects it with a reason.
- Only the water usage charge is reduced. Fixed charges and any separate sewer charge stay as billed. If tax is charged on water, reduce it in line with the water charge, and show it separately in the calculation.
- The metered m³ on the bill never changes.

## Who can have one

Refuse, with a plain explanation, when:
- **The house already had a leak allowance within three years.** This goes by house (the property or connection), not by member, so a change of occupant does not reset it. Measure from bill date to bill date **[default]**. Pending allowances also block a second one; rejected, withdrawn and undone ones do not count.
- **The member came to us more than 60 days after the bill date.** Record the date the member contacted us and test that date, not the date of entry or approval. Day 60 is still in time. The contact date cannot be in the future.
- **The leak bill itself rests on an estimated reading [default].** It needs an actual reading first.

Nobody can override the three-year or 60-day rule.

**Other choices [default]**
- Proof of repair: record the repair date and a note of what proof was seen (such as an invoice or photo). If there is none, warn both the recorder and the approver, but do not refuse.
- Leak over two bills: one leak may cover two consecutive bills of the same house and counts as one allowance for the three-year rule. Calculate each bill separately, and apply the 60-day rule to each. Neither leak bill may count towards normal use for the other. The second bill may be added after the first was agreed, but it needs its own agreement.
- Past allowances were entered as corrections, so the program cannot recognise them. If the house has a credit correction in the three years before the leak bill, show it as a warning to both people. Do not refuse because of it, and do not convert old corrections.

## Recording and agreeing

- Ilse selects the bill, enters the details and sees the full calculation before submitting. The allowance is then pending, and pending allowances change nothing: not the balance, the statement or the refund list.
- Only people with approval permission (Tomas and the manager) can agree or reject. Use the existing permission system, not names in the code. Ilse must not have it.
- The person who recorded an allowance can never agree to it, even with approval permission. Enforce this and the permission where the change is saved, not only on the screen.
- Give approvers a list of pending allowances with the full calculation, warnings and notes. Rejecting requires a reason. The recorder can withdraw a pending one.
- On agreement, check the rules and the bill again. If anything the calculation rests on has changed, do not apply it; have it recalculated and submitted again.
- Agreeing twice, or two people agreeing at once, must apply it only once.

## What happens to the money

On agreement, in one all-or-nothing step:
- If the bill is unpaid, the allowance reduces what is owed on it.
- If it is paid, the whole allowance is refunded to the member's bank account. It must not be left as credit for the next bill or automatically set against it.
- If it is partly paid, reduce what is still owed first and refund only the remainder.

Tomas needs a refund list he can open on Friday showing everything agreed and not yet paid out: member, house, bank account, amount, bill, who agreed, and the total. If the bank account is missing, still show the refund, clearly flagged. He marks each one paid with the date; it then leaves the open list but stays in the history, and cannot be paid twice. If the software already has a refund or payment process, use it. Do not build a new bank connection. Until paid, the account must show the money as a refund due, not as credit to spend.

## Undoing one [default]

- Never delete or edit an agreed allowance. Undo it with a visible reversing entry, with a reason, requested by one person and agreed by a different person with approval permission.
- Undoing restores what was owed. If the refund has not been paid, remove it from the refund list; if it has, that amount becomes owed by the member again.
- If a bill with an allowance is later corrected or cancelled, flag the allowance to the approvers. Do not silently recalculate it. They undo it and, if still justified, a new one is recorded for the corrected bill, keeping the original contact date.
- While a reversal or such a flag is open, hold any unpaid refund and show it as held.

## What people see

- **Member's statement:** a separate line reading "Leak allowance" (in the statement's language), with the amount and the bill it relates to, never labelled or grouped as a correction. A reversal reads "Leak allowance reversed". Do not alter statements already sent; show it on the next one, following how the software treats later entries.
- **A year later:** from the bill or the house, staff can open the allowance and see the whole calculation in readable steps: the earlier bills used with their dates, days and m³, which bills were left out and why, normal use, extra use, rates, each subtotal and the amount. Also show the contact date, repair details, notes, warnings, who recorded, agreed, rejected or undid it and when, and the refund date. Store these figures when it is agreed, so later changes to tariffs, bills or the program cannot change the explanation.
- **Quarterly report:** list each house given a leak allowance, with the amount and who agreed to it, and a total. Place it in the quarter it was agreed. Show a reversal as a separate negative line in the quarter it was agreed, with who agreed to that. Do not also count allowances under corrections.

## Limits

Ordinary corrections, existing bills and past data must keep working and reading as they do now. Any database change must be safe on live data. Do not add notifications, a member-facing request form or other extras.

## Check your work

Add automated tests in the project's existing style, and run the full test suite. Cover at least:
- the worked example above, and a bill whose tariff has since changed
- normal use from the same period last year, the 12-month fallback, bills of different lengths, excluded bills, and too little history
- day 60 accepted and day 61 refused; a second allowance just inside three years refused and at exactly three years accepted, including after a change of occupant
- a leak over two bills
- the recorder unable to agree, a user without permission unable to agree, and a double agreement applied once
- unpaid, partly paid and paid bills, and a refund that cannot be paid twice or spent on the next bill
- undoing before and after the refund is paid, and a bill corrected afterwards
- the statement wording, the quarterly report, and a stored calculation that stays the same after tariffs change
- ordinary corrections unchanged

Then walk through one paid bill in the running program from recording to refund, and look at the statement and report.

If the code conflicts with a rule here (for example, there is only one flat water rate, so the allowance would always be zero, or users cannot be told apart), stop and report that before building around it. Finish with a short plain-language summary: what changed, how to use it, which permissions to give to whom, the **[default]** choices made, and anything you could not test.
