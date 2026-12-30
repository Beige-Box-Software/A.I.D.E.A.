Build a small family Christmas wish list website. It runs on an old computer in our hall, and the 11 of us open it in a browser on our phones, tablets and computers over the home wifi. Its purpose is to stop anyone getting the same present twice without spoiling the surprise. Some of the people using it, including my parents, are not confident with computers.

## What it does

**Saying who you are**
- There are no passwords, PINs, accounts or emails. You open the site and tap your name from a list.
- The device remembers your choice. Every page shows whose name is in use, with an obvious way to switch, because some devices will be shared.
- You don't have our names, so start with an empty list and a simple way on the name page to add a person or correct a spelling. Refuse two identical names. Correcting a name must keep that person's list and ticks. Removing people is not needed.

**Your own list**
- Add, edit and remove things you would like. Each has a name, an optional note (size, colour, shop or web link), and a "big present, several people can chip in" option, off by default.
- Web links in notes should be tappable.

**Everyone else's lists**
- Choose a person and see their list, with what is still free, what is taken and by whom.
- On an ordinary present, one person can tick "I'm getting this". It then shows as taken to everyone except the list's owner, and nobody else can tick it.
- On a big present, any number of people can join in, and everyone except the owner sees who has. No amounts of money or payments.
- You can undo your own tick, but not anyone else's.

## Keeping the surprise

This matters most. When the person using the site is the list's owner, they must get no sign that anything on their list has been ticked.

- Enforce it on the server. Ticks on your own list must never be sent to your browser in any form, including page source, data responses, counts, error messages, or changes in order. Hiding them with styling or browser code is not enough. The server must also refuse to let you tick your own items.
- Your own list must look and behave exactly the same whether or not things are ticked. In particular, editing, removing, or changing the "big present" option must always work normally, with no warning or refusal caused by a tick.
- If you remove something that others have ticked, it disappears from your view, but those who ticked it still see it, marked as removed from the list, so they know before they buy or can return it. They can then clear their tick. If you edit a ticked item, the tick stays, and the people who ticked it can see that it changed and what it said when they ticked.
- If a big present with several people joined is changed to an ordinary one, everyone already joined stays and nobody new can join.
- After switching names on a shared device, the back button must not bring up the previous person's view from the browser's saved pages.

With no passwords, someone could pick another person's name and peek. We accept that and rely on trust. Don't add security for it, but state it plainly in the README.

## Other behaviour that must be right

- If two people tick the same ordinary present at nearly the same moment, exactly one succeeds. The other gets a friendly message saying who has it.
- A page left open may be out of date. The server checks the current state on every action, and pages show fresh information when loaded.
- Lists and ticks survive restarts and a sudden power cut.
- Text people type is displayed as plain text, never run as code.

## Look and feel

Large readable text, large buttons, plain words, good contrast, and a layout that works on a small phone first. Say what happened after each action, such as "You're getting this". Don't rely on colour alone to show what is taken. Ask for confirmation before removing an item, using the same wording every time. A little Christmas feeling is welcome if it stays clear and light.

## Technical constraints

- I don't know the hall computer's operating system or age, so assume it is slow and could be Windows or Linux. Use Python 3 with only its standard library, and SQLite in a single data file. Keep to features available in Python 3.8 so older systems can run it. If you find a strong reason to choose something else, explain it in the README.
- No build step, no outside services, and no fonts or scripts loaded from the internet. It must work with the internet down as long as the wifi is up.
- One command or double-click starts it. It listens on the home network and prints the address to type on other devices.
- It is for the home network only. Don't set up internet access.

## Leave out

Payments, email or phone notifications, chat, looking up products or prices, an administrator role, and a separate app. Keep the code small.

## README

Write it for someone who is not a programmer. Cover, for both Windows and Linux: installing Python if needed, starting the site, making it start when the computer turns on, finding the address and keeping it from changing, and allowing it through the firewall. Also cover copying the data file safely as a backup, and starting afresh next Christmas by setting the old data file aside.

## Before you finish

Write automated tests that run with one command, covering at least:
- The owner's responses are the same before and after others tick, untick or join in on their items, across every page and data response the owner can reach.
- The owner can edit, remove and change the big present option on ticked items without any difference in response, and those who ticked see the right result.
- Owners cannot tick their own items, and nobody can undo another person's tick.
- Two simultaneous ticks on an ordinary present leave one winner, while several people can join a big one.
- Data is still there after a restart.

Then run the real site and go through it as three different people, including at phone width if you have a browser available. Fix what you find. Make sensible choices on small details rather than stopping to ask. At the end, tell me briefly how to start it, what you chose, and anything you could not check, such as running it on the actual hall computer.
