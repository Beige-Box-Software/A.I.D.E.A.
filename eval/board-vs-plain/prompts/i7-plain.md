Build a wedding seating planner: a web page served from my laptop that my sister and I both use to seat about 120 guests at tables of 8 or 10. She opens it from her own laptop on the same home wifi, and we must always be looking at the same plan. We'll use it for several weeks, and people keep changing their minds, so moving guests, undoing, and never losing work matter most.

## What it does

**Guests**
- Paste a guest list into a text box, one name per line. Trim whitespace and ignore blank lines.
- I will paste again later as the list changes. Pasting only ever adds: it never removes or unseats anyone already there. Before adding, show how many names are new and which ones match a guest already in the plan or repeat within the paste (ignoring case and extra spaces). Skip those by default, but let me add any of them anyway, since two guests can share a name.
- Also allow adding, renaming and removing a single guest.
- Each guest can have a short free-text note, such as "vegetarian" or "nut allergy". Show the note next to the name wherever the guest appears, without needing to hover or click.

**Tables**
- Add a table with a name or number and a number of seats. Offer 8 and 10 as quick choices but accept any sensible number. Make it quick to add several at once.
- Rename, resize and delete tables. Deleting a table returns its guests to the unseated list. Don't allow a table to be resized below the number of guests sitting at it; say why.
- Guests are assigned to a table, not to a particular chair.
- Each table shows its guests and how full it is, e.g. "7 of 8".

**Moving people**
- Drag a guest between tables, or between a table and the unseated list. Also provide a way that doesn't need dragging, such as selecting a guest and choosing a table, because dragging across a long page is awkward.
- A full table refuses another guest with a clear message, and the guest stays where they were.
- The unseated list is always in view with a count, including while scrolling through the tables.
- A search box finds a guest by name and shows which table they're at.

**Undo and redo**
- Undo and redo buttons, plus the usual keyboard shortcuts. While the cursor is in a text field, the shortcuts should do normal text undo.
- Undo covers every change to the plan: moves, pastes, notes, renames, and adding, resizing or deleting tables or guests. One action is one step: a whole paste undoes at once, and undoing a table deletion brings back the table with its guests in it.
- There is one history shared by both of us, in the order changes happened. Undo reverses the latest change, whoever made it. Show what will be undone next, e.g. "Undo: moved Anna Smith to Table 4", so neither of us reverses the other's work by surprise.
- Keep at least the last 100 steps, and keep them across page reloads and server restarts. Making a new change after undoing clears the redo steps, as usual.

**Sharing the plan**
- The server on my laptop holds the only real copy. A change on one laptop appears on the other within about a second, without refreshing.
- If we both change things at nearly the same time, neither change may silently disappear, and a table must never end up over its limit. The server applies changes one at a time and checks each one against the current plan. If one can't be applied any more, tell the person who made it.
- A live update must not wipe out what the other person is typing or interrupt a drag.
- If a browser loses its connection, say so clearly and block editing until it is back. Then reconnect automatically and load the current plan.

**Keeping it safe**
- Save every change to disk on my laptop as it is made, in a way that a crash or power cut mid-save can't corrupt the plan.
- Keep dated backup copies automatically, at least one for each day the plan changes, and explain in the README how to restore one.
- If the saved file can't be read at startup, stop with a clear message. Never quietly start with an empty plan over the top of it.

**Printing**
- Print one sheet per table, each starting on a new page, using the browser's normal print dialog. Allow printing all tables or just one.
- Each sheet has the table name, the number of guests, and the guests' names with their notes. Make the notes stand out: the venue will rely on them for allergies, so they must never be cut off or left out, and must still be clear in black and white.
- No buttons or other page controls on the printout. It should fit A4 and US Letter.
- If guests are still unseated when I print, warn me on screen and let me carry on.

## How to build it

- Keep it small: one server process, one page, a local data file or SQLite, few dependencies. Choose the stack yourself. If the folder you're working in already has a project in it, follow its conventions.
- It must work with no internet connection, so don't load fonts or scripts from elsewhere.
- I'm not necessarily technical. Starting it should take one command or a double-click, and on start it should print the address for me and the address for my sister to type in. The README should cover, in plain language: installing, starting and stopping, how my sister connects, what to do if her laptop can't reach mine (firewall, my laptop asleep, address changed), where the plan is saved, and restoring a backup.
- There's no login; anyone on the home wifi with the address can edit. Mention that in the README. Treat names and notes as plain text, so nothing pasted in can run as code on the page.
- Aim for a plain, readable layout that stays comfortable with 120 guests and around 15 tables on a laptop screen.

Leave out: accounts, cloud hosting, a phone layout, a drawn floor plan of the room, automatic seating suggestions, RSVPs, and more than one event.

## Before you say it's finished

Write automated tests for the plan logic: table limits, pasting with duplicates, undo and redo of every kind of change, and saving and reloading. Then run the real app and check these with two separate browser sessions open:

1. Paste 120 names, create 15 tables of mixed 8 and 10 seats, and seat people. The unseated count is right throughout, and both sessions match.
2. Move guests from both sessions, including both trying to take the last seat at a table at once. One succeeds, the other is told why not.
3. Make at least ten mixed changes, including deleting a table with guests, then undo them all and redo them all. The plan is exactly right at each end.
4. Restart the server. The plan, the notes and the undo history are still there, and both pages reconnect by themselves.
5. Look at the print output for a full table of 10 with some long notes. Every name and note is readable.

Make reasonable decisions on small details without stopping to ask. When you're done, tell me how to start it, any decisions you made that I might want to change, and anything you couldn't check, such as connecting from a real second laptop.
