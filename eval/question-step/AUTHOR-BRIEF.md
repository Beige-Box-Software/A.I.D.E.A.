# What to make

Material for a study of how well strong coding agents change existing software from a rough request. Earlier rounds showed that these agents get right nearly everything that the request states or the code implies. What they miss is what the person knows and has not said, so that is what this round is about. Work only in your own folder. Do not read other folders on this machine, do not use any skill, and do not browse.

You are given a field: a kind of small organisation. Picture the software it already uses day to day, and write one file in your folder.

## `material.json`

- `idea`: the change request, 2 to 5 sentences, in the voice of the person who runs the organisation and uses the software. They are not a programmer and have not read the code. They say what they want and why, leave the gaps a real request leaves, and do not mention the consequences elsewhere in the system. It must be one change that cuts across the application, a sitting's work for a strong agent.
- `facts`: 12 facts this person knows and would tell anyone who asked, each one or two plain sentences.
  - Six are **deciding** facts: how this organisation wants the change to behave in a situation that will certainly come up. Each decides something where a sensible builder's own guess would probably differ, and where a wrong guess would cost them money, time or trouble. Each is about a different side of the change. Each is something an experienced person could see needs asking just from reading the request, without the code: not a private quirk that nobody could think to ask about. Each stands on its own.
  - The other six are ordinary context (how many people, what computers, who uses it, what they do today) and hint at nothing.
  - Mix the two kinds. Do not say in `idea` that there is more to know, and do not let `idea` give a deciding fact away.
- `deciding`: the positions of the six deciding facts in `facts`, counted from 1.

Format: {"name":"two to four words","idea":"...","facts":["..."],"deciding":[n,n,n,n,n,n]}

Do not run commands, and do not read or change any other file. Reply with one line per deciding fact on what a builder would probably have guessed instead, under 150 words in all.
