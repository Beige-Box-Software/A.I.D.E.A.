Build a small web app for selling raffle tickets at a school PTA summer fair. It runs on one laptop, and three or four volunteers use it at the same time from their phones' browsers over the same wifi. The person running it is not a developer.

There are 500 tickets, numbered 1 to 500, at £2 each, and 6 prizes. Last year the same number was sold twice. Preventing that matters more than anything else here.

## What it does

**Selling page (phones)**
- The seller enters the buyer's name, phone number and number of tickets. All three are required. The quantity is a whole number of at least 1. Keep phone numbers as text, so leading zeros survive, and accept spaces and a leading +.
- Show the price for the quantity entered, so the seller knows what to collect.
- On submit, the server allocates the next unsold numbers in order. Show the allocated numbers and the amount due large and clearly, with a button to start the next sale.
- If fewer tickets remain than requested, sell none, and say how many are left.
- Show the number of tickets left. Don't show other buyers' names or phone numbers on this page.

**Organiser page (laptop)**
- Tickets sold, tickets left, and money expected (tickets sold × £2), refreshing automatically every few seconds.
- A list of sales with name, phone, ticket numbers and amount.
- The address sellers should open on their phones.
- A "Draw winners" button, with a confirmation that says drawing closes sales for good.
- The page and its actions, including the draw, work only from the laptop itself. Enforce this on the server by checking for a loopback connection, not just by hiding a link.

**The draw**
- Pick 6 different tickets at random from those sold, each with an equal chance, using a cryptographically secure random source. Assign them to Prize 1 to Prize 6, and show the ticket number, name and phone for each.
- One person may win more than one prize if they hold several winning tickets.
- The draw happens once. Save the result, and show the same winners after a refresh, a second click or a restart. Sales are refused from then on.
- If fewer than 6 tickets have been sold, refuse to draw, explain why, and leave sales open.

## Things that must hold

- **No number is ever sold twice**, even when several sellers submit at the same instant. Allocate on the server in a single database transaction, and also have the database enforce that each ticket number is unique and between 1 and 500. A sale is saved completely or not at all. A sale and the draw cannot overlap.
- **A retry never creates a second sale.** Wifi will be patchy across a field, so a sale may be saved while the reply is lost. Give each sale attempt a unique ID created on the phone, and have the server return the original numbers if it sees that ID again. Keep the unfinished attempt in the phone's browser storage so that retrying still works after a page reload. When the server can't be reached, say that the sale is not confirmed and offer a retry of that same attempt; never show ticket numbers the server hasn't confirmed. Note that `crypto.randomUUID()` is unavailable on pages served over plain http from a LAN address, so generate the ID another way, such as with `crypto.getRandomValues()`.
- **Nothing is lost if the app or laptop restarts.** Commit each sale to disk before confirming it. Starting the app again must continue with the existing data and never wipe it.
- **It works with no internet.** Load no fonts, scripts or styles from outside.
- Treat buyer names as untrusted text, and escape them wherever they are displayed.

## How to build it

Use Python 3 with only the standard library (its HTTP server in threaded mode, and SQLite), plus plain HTML, CSS and JavaScript. There should be nothing to install except Python and no build step. Listen on the local network, and print both the organiser address and the phone address at startup. Allow the port and database file to be set on the command line, so a practice run can use a separate file.

Make the selling page comfortable to use one-handed on a phone outdoors: large text and buttons, high contrast, and a numeric keypad for the phone and quantity fields.

Leave out accounts, online payment, texting buyers, and editing or refunding sales.

Include a short README in plain English, for Windows and Mac: how to start the app, how sellers connect, how to do a practice run and then start with fresh data, how to back up the data file, and what to check if phones can't connect (firewall prompt, guest wifi that isolates devices, laptop going to sleep). Mention that anyone on the same wifi can open the selling page, and that the data file contains names and phone numbers, so should be deleted once it is no longer needed.

## Checking it

Write automated tests, also using only the standard library, and run them against a real running server with a temporary database. Cover:
- many simultaneous sales of varying sizes, enough to try to oversell: no number is duplicated, none falls outside 1 to 500, and the totals match the sales
- the same attempt ID sent twice, including both at once: one sale, same numbers returned
- a request for more tickets than remain: nothing sold
- invalid input rejected by the server
- data and draw results surviving a restart
- the draw: 6 different sold tickets, repeat draws return the same result, sales refused afterwards, and refusal when fewer than 6 are sold
- organiser page and actions refused for non-loopback connections

If you have a browser available, also go through a sale and a draw at phone and laptop sizes. Make sensible choices on small details rather than stopping to ask. When you finish, say how to start the app, what you tested, anything you could not test (such as real phones on real wifi), and any choices the organiser should know about.
