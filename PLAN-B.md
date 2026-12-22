# Plan B — stock Elementor only

No custom CSS, no JavaScript, no extra plugins.

Full illustrated version, with the build-order diagram:
https://example.com/plan-b-illustrated

## What changes

**The data you collect is identical.** Same questions, same field IDs, same Standards
mapping in the CSV headers. Plan B only removes things sitting between the respondent
and the form.

| Feature | Plan B | Instead |
|---|---|---|
| All 48 questions, verbatim | Kept | — |
| Routing to the right survey | Kept | — |
| Anonymous option | Kept | — |
| Standards mapping in CSV | Kept | — |
| Required answers | Kept | Elementor's own validation |
| Thank-you pop-up | Kept | Static message, no answers listed |
| Brand colours and Quicksand | Kept | Global Settings + Style tab |
| Segmented rating scale | Lost | Plain inline radios: 1 2 3 4 5 N/A |
| Choice cards with captions | Lost | Plain radios, one line each |
| 16-tick progress bar | Swapped | Native step bar, if you use Steps |
| List of what you missed | Lost | One generic error message |
| Answers shown back | Lost | Nothing |
| Client name required if named | Lost | Field stays optional |

The loss that gets felt is the missing-answer list. On a sixteen-question form Elementor
says only that something is wrong; the respondent then hunts for the blank row. Keeping
every rating **Required** limits it, because the browser jumps to the first empty one.

## Build order

Two things must exist before the forms that point at them:

- The **four pages** must be published before the gate's redirect can name their URLs.
- The **pop-up** must exist before a form can select it in Actions After Submit.

So: brand → pages → pop-up → gate form → client survey → duplicate twice → style → test.

## Steps

1. **Brand once.** Site Settings → Global Colors (`#C72878`, `#8C003F`, `#17171F`, `#F3F3F3`)
   and Global Fonts (Quicksand). Everything added afterwards inherits it.
2. **Four blank pages, published:** `/feedback/`, `/feedback-client/`, `/feedback-nok/`,
   `/feedback-worker/`.
3. **Thank-you pop-up.** Templates → Popups. Heading, a line of text, a close button. Publish
   with no trigger and no display conditions.
4. **The gate** on `/feedback/`: radios `relationship` and `mode`, text `name`, then
   Actions After Submit → Redirect to
   `https://example.com/feedback-[field id="relationship"]/?eu_mode=[field id="mode"]&eu_name=[field id="name"|urlencode]`
5. **The client survey:** one Form widget holding hidden `mode` and `name`, radio
   `completed_by`, an HTML field with the rating key, the 16 rating radios, textarea
   `comments`, one submit button. Actions: Collect Submissions + Popup.
6. **Duplicate twice** for the family and workforce pages. Swap the statements and the field
   IDs, drop `completed_by`, and add optional `client_name` on the NOK page only.
7. **Style tab pass.** Button border radius 999 gives the pill. Never white text on amber
   `#F1AD2E` — that pairing is 1.95:1 and fails contrast.
8. **Test** all three paths, anonymity, validation, the pop-up, Submissions and the CSV.

Field IDs for all three surveys: `elementor/field-ids.md`.

## Moving to Plan A later

Nothing here has to change. Paste the stylesheet and the script and the four missing
behaviours appear. No field, ID or page is affected.
