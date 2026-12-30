Build a small JavaScript module that turns a blind measurement typed by a customer into millimetres.

## Background

A business sells made-to-measure blinds online. Its order form has free-text boxes for the width and the drop, and customers type things like `120cm`, `1.2m`, `1200mm`, `47 1/2"`, `4'6"` and `3ft 11`. The developer who looks after the site will call this module with whatever was typed in one box. A blind cut to the wrong size is £80 wasted, so the overriding rule is: **if there is real doubt about what the customer meant, refuse and say so. Never guess.** Wrongly refusing costs the customer a moment; wrongly accepting costs a blind.

## What to deliver

- One module with no runtime dependencies, usable in the browser and in Node. If there is an existing project here, follow its module format and conventions; otherwise use a plain ES module.
- Automated tests, using the project's test runner if it has one, otherwise Node's built-in one.
- A short usage example in a comment at the top of the module.

Only the module is wanted: no form, page, styling or package publishing.

## Interface

Export one function, `parseMeasurement(input)`. It never throws, and returns one of:

- `{ ok: true, mm: 1206.5 }`
- `{ ok: false, message: "..." }`

`mm` is a number. Do not round it to a whole millimetre, because how to round for cutting is the business's decision; only remove floating-point noise (4 decimal places is plenty), so `1.2m` gives exactly `1200`. Say in the usage comment that imperial sizes can give fractions of a millimetre.

`message` is shown directly to the customer: one or two short, friendly sentences in plain British English that say what to fix, with an example. Tailor it to the problem where that helps. For `120`, something like: "Please add the unit, for example 120cm, 1200mm or 47in." Do not suggest which reading was probably meant, and do not repeat the customer's text in the message, so that it is safe to put on a page.

## What to accept

The whole input must be understood. Never pull a number out of text that is only partly recognised.

- Units: mm, cm, m, inches and feet, in any letter case, with their usual abbreviations, singular and plural words, and British and American spellings.
- Foot and inch marks: straight and curly quotes, prime characters, and two single quotes typed for inches.
- Extra spaces anywhere sensible, no space before the unit, and a full stop after an abbreviation (`47 in.`).
- Decimals with a point, including `.5m`.
- Fractions of an inch or foot: `1/2"`, `47 1/2"`, `47-1/2"`, `47½"`, `4' 6 1/2"`, `4 1/2 ft`.
- Feet followed by inches. The inch unit may be missing (`3ft 11`, `4'6`), since a number straight after feet means inches.
- Metres followed by centimetres when both units are given (`1m 20cm`).
- A comma as a thousands separator in millimetres only (`1,200mm`).

## What to refuse

- Empty input, non-string input, or anything with no recognisable measurement.
- A number with no unit, such as `120`, `1.2` or `47 1/2`. Do not infer the unit from the size of the number.
- `4 6`, and `1m 20`, where the second part's unit is unclear.
- Decimal feet, such as `4.6ft` or `5.11'`, because people write this to mean 4ft 6in. Ask for feet and inches.
- Feet and inches where the inches are 12 or more, or the feet are not a whole number (`4'14"`, `4 1/2ft 6in`). Similarly, metres and centimetres where the centimetres are 100 or more or the metres are not whole.
- A fraction equal to or greater than one, or with a zero denominator. `471/2"` may be 47 1/2 with the space missing.
- Any other comma, such as `1,2m` or `1,200m`, and millimetres with exactly three decimal places, such as `1.200mm`, where the point may be a thousands separator.
- More than one measurement, ranges, approximations and leftover words: `120cm x 90cm`, `120cm (47in)`, `120-125cm`, `about 120cm`, `120cm wide`.
- Zero and negative sizes.

If you meet a form not covered here, accept it only if it has a single reasonable reading; otherwise refuse it.

The module does not know which sizes the business can make, so do not invent a minimum or maximum. Mention in the usage comment that the caller should check its own size limits afterwards.

## Tests

Cover every example and rule above, and check the exact values for these:

| Input | mm |
|---|---|
| `120cm` | 1200 |
| `1.2m` | 1200 |
| `1200mm` | 1200 |
| `47 1/2"` | 1206.5 |
| `4'6"` | 1371.6 |
| `3ft 11` | 1193.8 |

For every refusal, check that `ok` is false, that there is a non-empty message and that no `mm` is returned.

Run the tests and get them passing before you finish. Then report briefly how to call the module, and list any decisions about ambiguous input that you made beyond this brief, so the owner can check them. Also point out that decimal feet and numbers without a unit are deliberately refused, and that the result is not rounded.
