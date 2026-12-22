# Six-monthly feedback form — working prototype

A front-end prototype of the six-monthly feedback surveys, built to be reviewed and
clicked through before the form is rebuilt in WordPress with Elementor.

Just open `index.html` in a browser — double-click it in Finder, or:

```bash
open index.html
```

No server is needed; it runs fine over `file://`. If you do want one (handy for testing
on a phone over the local network), pick a free port:

```bash
python3 -m http.server 8080
```

## The flow

1. **Filtering questions** — relationship to the service (Client / Next of kin / Worker),
   then name or anonymous.
2. **The matching survey** — 16 rating statements (1–5 plus N/A) and one comment box.
3. **Confirmation pop-up** — thanks the respondent and shows a reference number.

Relationship decides which question set opens:

| Answer | Survey |
|---|---|
| Client | Client Care Experience Survey |
| Next of kin | Family and Representative Care Experience Survey |
| Worker | Workforce Quality and Safety Survey |

## Name and anonymity rules

- Anyone may answer anonymously; no name is then requested or stored.
- A **next of kin who gives their name** is also asked for the **client's name**, so the
  feedback can be matched to the right person's care. Both are required together.
- A next of kin who stays anonymous is asked for **neither** name.
- The client survey keeps the document's "This survey was completed by" tick box
  (Me / A family member or representative helping me) so results can be reported by voice.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page structure for all three stages and the pop-up |
| `assets/styles.css` | All styling |
| `assets/surveys.js` | The three question sets, verbatim from the source document |
| `assets/app.js` | Stage flow, validation, submission |

## Notes for the Elementor build

- **Question text lives in one place.** `assets/surveys.js` is the only file to edit when
  wording changes. Each question carries its Aged Care Quality Standards `outcome`
  (for example `S1 – 1.1`). That mapping is never shown to the respondent — the source
  document asks for the column to be removed before distribution — but it is attached to
  every answer in the submission payload so results can be reported by Standard and
  Outcome without re-joining to the document.
- **There is no back end.** Submissions are written to `localStorage`. In WordPress this
  is where the form handler goes. To inspect the machine-readable payload while building,
  open the browser console and run:

  ```js
  JSON.parse(localStorage.getItem('enableu.feedback.submissions'))
  ```

  The pop-up deliberately does **not** show that JSON. Respondents get "See my answers",
  a plain-language read-back of each statement and the words they chose ("4 · Agree",
  "Not applicable, or you did not know") — the same wording they saw while answering.
- **All 16 ratings are required**, with N/A always available as a valid answer, since N/A
  explicitly means "does not apply / don't know". The comment box is optional.
- **Accessibility** is doing real work here, because the audience includes older clients
  and people with low vision: 56px minimum touch targets, full keyboard operation of every
  rating (arrow keys, Home/End), visible focus rings, an error summary that links to each
  missed statement, and `prefers-reduced-motion` support. Elementor's default form widget
  will not give you these — the rating rows in particular need custom markup.
- **The rating scale never uses colour to encode agreement.** Segments fill toward the
  chosen value, so the scale stays readable for colour-blind respondents and no rating
  looks like a "bad" red answer.
- The header badge is a **text stand-in for the logo**. Swap it for the real logo SVG
  (`.brand__badge` in `index.html`). Question wording stays neutral ("the organisation",
  "workers") so one set serves both entities.

## Mobile

Checked at 320px, 375px and in landscape. No horizontal overflow at any stage, and every
control meets the 44px touch minimum.

The rating row is the tightest thing on the page, so it gets special handling below 480px:
the statement number moves inline with its text and the card padding shrinks. Without
that, the number column and padding squeezed each rating button to about 33px on a 320px
phone — under the touch minimum. It is now 48px there and 59px on a 375px phone.

Other mobile-specific behaviour worth keeping if you rebuild this:

- **Hover styles are behind `@media (hover: hover)`.** On touch, a tapped element keeps
  its hover state until you tap elsewhere, which made answered rows look mis-selected.
- **The body is pinned, not just `overflow: hidden`, while the pop-up is open.** iOS
  Safari ignores `overflow: hidden` on `body` and scrolls the page behind the overlay.
  The scroll offset is stored in `--locked-top` and restored on close.
- **The pop-up is the single scroll container on small screens**, rather than a scrolling
  panel nested inside a scrolling pop-up.
- **Opening "See my answers" uses `focus({preventScroll: true})`.** Without it the pop-up
  jumps down and pushes Done off-screen in landscape.
- **`scroll-margin-top` on each question**, so the sticky progress bar never covers a
  statement jumped to from the error summary.
- Inputs are 17px, above the 16px threshold that makes iOS Safari auto-zoom on focus.
- Safe-area insets are respected on notched phones.

Two inline links in the footer (phone and email) sit below 44px. They are inside a
sentence, which WCAG 2.5.8 exempts, and padding them would break the text flow.

## Brand

Styled to match https://example.com. Colours were sampled from a capture of the live site
rather than guessed, and every pairing used here meets WCAG AA:

| Token | Hex | Used for |
|---|---|---|
| `--magenta` | `#C72878` | Primary: buttons, selected ratings, progress, footer |
| `--magenta-deep` | `#8C003F` | Hover and pressed states, text on magenta tints |
| `--magenta-tint` | `#F6DEEB` | Filled gauge segments |
| `--amber` | `#F1AD2E` | Step markers only |
| `--petrol` | `#0A3953` | Focus rings, selected N/A |
| `--ink` | `#17171F` | Body text |
| `--paper` | `#F3F3F3` | Page background |

Type is **Quicksand** throughout, as on the site.

Two things to preserve if you restyle further:

- **White text on amber is 1.95:1 and fails AA.** Amber may only ever carry dark ink.
  That is why the step markers use `--ink`, not white.
- **Focus rings are petrol, not magenta**, so the ring stays visible on top of magenta
  buttons and selected rating segments. A magenta ring would disappear on both.
- A print stylesheet is included, so the same survey prints as a paper copy.
