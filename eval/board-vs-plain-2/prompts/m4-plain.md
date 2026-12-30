# Add a proper way to cancel a job

## Background

This is the software a picture-framing business uses to run its jobs. Customers ring up and call jobs off, and there is no way to record that. Staff currently change the price to nothing and push the job through as if it had been collected, which spoils the owner's figures.

We want to cancel a job and record why, so that the workshop stops work on it, the figures come out right, and the owner can see each month how many jobs were called off and for what reasons.

I have not seen the code. Before changing anything, find out how it handles job stages, users and permissions, ticket prices (especially the moulding price), deposits and payments, customer balances, the workshop's lists and every report or total that counts jobs or money. Follow its existing patterns and wording, and reuse what is there.

## What the owner has decided

**Who can cancel, and when**
- Until the moulding has been cut, Colin or Priya can cancel a job on their own. So can the owner.
- Once the moulding has been cut, only the owner can cancel it.
- Enforce this where the change is saved, not just by hiding a button. Check it against the job's state at that moment, in case the moulding was cut while the screen was open.
- Use the existing accounts or roles to tell these people apart; don't write names into the code if there is a better way.

**What the customer owes**
- Cancelled before the moulding is cut: nothing.
- Cancelled after it is cut: the moulding, at the price on that job's ticket, not a recalculated or current list price. Nothing for the glass, the mount or the making up.

**Deposits**
- A deposit is not handed back. It stays in the customer's name as credit and comes off their next job.
- This applies whether or not the moulding was cut.

## How it should work

**Cancelling**
- Add a cancel action to the job, with a required reason and a confirmation. Before confirming, show what the customer will owe and how much will be held as credit.
- Record the reason, any note, who cancelled it and when.
- "Cancelled" is its own final outcome, distinct from collected. Keep the job, its original ticket and its prices; don't delete it or set the price to nothing.
- A collected job can't be cancelled, and a job can't be cancelled twice. Saving the cancellation, charge and credit must all succeed or all fail.

**Workshop**
- A cancelled job drops out of the workshop's work lists and queues and can't be moved on to further stages. It can still be looked up and is clearly marked cancelled, with its reason.

**Figures**
- Cancelled jobs don't count as collected, completed or outstanding work, and their original price doesn't count as sales or as money owed. Check every place that totals jobs or money, including exports.
- A moulding charge does count, as money owed and then paid, in the way the software already treats other charges.
- Moving a deposit to credit, or using that credit later, must not count the same money as received twice.

**Credit**
- Show the customer's credit on their record, and apply it automatically to their next job, up to what that job costs. Anything left over stays as credit.
- If a job that used credit is itself cancelled, that credit goes back to the customer.

**Month-end view**
- For a chosen month, show how many jobs were cancelled and the number for each reason, with a way to see the jobs and notes behind them. Put it with the existing reports.

## Choices made for the owner

The owner left these to our judgement. Build them this way and mention them in your summary:
- Reasons are a short fixed list plus an optional note, so they can be counted. Start with: Changed their mind; Too expensive; Taking too long; Going elsewhere; Our mistake or problem; Other. "Other" requires a note. Make the list easy to change later.
- The monthly count goes by the date the job was cancelled, not the date it was booked in.
- Leave old jobs that were set to nothing and marked collected exactly as they are. We can't be sure a zero price means a cancellation. Say in your summary that earlier months' figures will still include them.

## If the code leaves something unclear

- **Moulding cut:** use the existing stage or record that shows it. If there isn't one, add the smallest way for the workshop to mark it, and make sure jobs already in progress when this goes live aren't silently assumed to be uncut.
- **Moulding price:** if the ticket doesn't hold it separately, don't guess a figure. Have the owner enter the moulding price from the ticket when cancelling.
- **Deposit and moulding charge on the same job:** the owner said the deposit is for the next job, so keep the whole deposit as credit and show the moulding charge separately as owed. Don't set one against the other. Raise this in your summary so the owner can confirm it.
- **Payments beyond a deposit:** the owner wasn't asked about a customer who has paid more than a deposit, or in full. Hold that money as credit too, so none is lost, and raise it in your summary.

## Out of scope

Don't add refunds, customer messages, a way to undo a cancellation or a general rework of jobs or reports. Existing data must survive any database change intact.

## Checking it

Add tests in the project's existing style and run the full suite. Cover at least:
1. Colin or Priya cancels before cutting: nothing is owed, and the job leaves the workshop's lists.
2. Colin or Priya tries after cutting: refused, including when the request bypasses the screen.
3. The owner cancels after cutting: only the ticket's moulding price is owed.
4. No reason, or "Other" with no note: refused. An already collected or cancelled job: refused.
5. A deposit becomes credit, comes off the next job, any remainder is kept, and the money is counted as received only once.
6. The sales and collected figures leave out cancelled jobs but include a moulding charge.
7. A job booked in one month and cancelled in the next appears in the second month's count, under the right reason.

Also go through a cancellation in the running software if you can.

Finish with a short summary in plain language for the owner: what changed, how to use it, what you tested, anything you couldn't check, and the points above that need confirming.
