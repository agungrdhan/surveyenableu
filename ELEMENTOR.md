# Building this in Elementor

## Short answer

**Elementor Free: no.** It has no form widget at all — only layout and content widgets.

**Elementor Pro, stock widgets only: about 80%.** Structure, questions, ratings,
thank-you pop-up and data storage all work natively. Four gaps remain.

**Elementor Pro plus your own CSS and JS: all of it.** The four gaps come to roughly
130 lines of JavaScript, and this is the recommended approach — see "Closing the gaps"
below.

The single biggest constraint: **Elementor Pro has no built-in conditional field logic.**
You cannot natively say "show the client's name only if this person chose to be named."
The architecture below works around that by splitting the survey across pages, so the
routing does the job conditional logic would have done.

## What is native and what is not

| Prototype feature | Elementor Pro | How |
|---|---|---|
| Relationship / name gate | ✅ Native | Form widget + Redirect action |
| Routing to 3 different surveys | ✅ Native | Redirect URL with `[field id="…"]` |
| 16 rating statements, 1–5 + N/A | ✅ Native | Radio field, "Inline List" on |
| Required ratings + validation | ✅ Native | Mark each field Required |
| Comment box | ✅ Native | Textarea field |
| Thank-you pop-up | ✅ Native | Popup Builder + "Popup" submit action |
| Storing responses | ✅ Native | "Collect Submissions" action, CSV export |
| Brand colours and Quicksand | ✅ Native | Site Settings → Global Colors / Fonts |
| Segmented gauge look | ⚠️ CSS snippet | ~40 lines, provided below |
| Progress indicator | ⚠️ Substitute | Native multi-step progress bar instead of 16 ticks |
| Client-name conditional rule | ❌ Not native | Page split, or ~15 lines of JS, or an addon |
| Error summary with jump links | ❌ Not native | Elementor shows one generic message |


## Closing the gaps with snippets

Everything the stock widgets cannot do is reachable with your own code on top. The four
gaps come to roughly **130 lines of JavaScript** in total, and the largest single piece is
under 50.

| Gap | Approach | Size | Risk |
|---|---|---|---|
| Conditional client name | Read `mode` from the URL, set `required` | ~15 lines | Low |
| 16-tick progress spine | Count checked rating groups on `change` | ~30 lines | Low |
| Error summary with jump links | Validate on submit in the capture phase, before Elementor | ~45 lines | Medium |
| Answer read-back in the pop-up | Capture answers on submit, render on `submit_success` | ~35 lines | Medium |

The two low-risk snippets only ever touch fields you named yourself. They cannot be broken
by an Elementor update.

The two medium-risk ones reach into Elementor: the error summary intercepts submit
*before* Elementor's own validation runs, and the read-back listens for the
`submit_success` event Elementor fires on the document. Both are stable, widely-used
integration points, but neither is a contract Elementor promises to keep.

### Where the code should live

CSS goes in **Site Settings → Custom CSS**. For the JavaScript use a **child theme** or a
snippets plugin such as WPCode — *not* an HTML widget on each page. Three survey pages
means three copies of the same script to keep in sync, and they will drift.

**Make breakage cheap to fix.** Put every Elementor selector in one config object at the
top of the file, and have each snippet return early if what it expects is not on the page.
Then an Elementor change is a one-line edit, and a broken snippet leaves a plain working
form rather than a dead one. Note the Elementor version you built against, and re-test
after each major update.

```js
// Keep every assumption about Elementor's markup in one place.
var EU = {
  scale:   '.eu-scale, [class*="elementor-field-group-q"]',
  group:   '.elementor-field-group',
  form:    '.elementor-form',
  fieldName: function (id) { return '[name="form_fields[' + id + ']"]'; }
};
```

Worth being clear about the trade: you accept a little fragility in exchange for a form
whose **questions stay editable in the WordPress interface** and whose **responses land in
a real database with CSV export**. The prototype has neither — it stores to `localStorage`,
which is not a submission path. That trade is worth making.

## Recommended structure — four pages, no addons

```
/feedback/                 the gate: relationship + name/anonymous
        │
        │  Redirect: /feedback-[field id="relationship"]/?mode=…&name=…
        ▼
/feedback-client/     16 client statements     ─┐
/feedback-nok/        16 family statements      ├─ each ends in the same pop-up
/feedback-worker/     16 workforce statements  ─┘
```

Splitting by page is what makes this work without conditional logic. The client-name
question only exists on the Next of Kin page, so only next of kin ever see it — no
show/hide rule required.

---

# Step by step

## Step 0 — Prerequisites

- Elementor **Pro** (the free version has no Form widget)
- Four blank pages: `/feedback/`, `/feedback-client/`, `/feedback-nok/`, `/feedback-worker/`
- Set all four to your full-width / no-sidebar template

## Step 1 — Set up the brand once

**Elementor → Site Settings → Global Colors.** Add:

| Name | Hex |
|---|---|
| Brand Magenta | `#C72878` |
| Magenta Deep | `#8C003F` |
| Magenta Tint | `#F6DEEB` |
| Amber | `#F1AD2E` |
| Petrol | `#0A3953` |
| Ink | `#17171F` |
| Paper | `#F3F3F3` |

**Site Settings → Global Fonts.** Set the primary family to **Quicksand** (Elementor
pulls it from Google Fonts). Body weight 500, headings 600.

Doing this first means every widget you add afterwards inherits the brand.

## Step 2 — Build the gate page (`/feedback/`)

Add a **Form** widget with three fields:

| Field | Type | Options / value | Required |
|---|---|---|---|
| Your relationship to the service | Radio | `client`, `nok`, `worker` | Yes |
| How would you like to answer? | Radio | `named`, `anonymous` | Yes |
| Your full name | Text | — | No |

Set the **field IDs** (Advanced tab on each field) to `relationship`, `mode` and `name`.
The IDs matter — the redirect URL uses them.

For the radio labels, use friendly text but keep the **values** as above. In Elementor you
write options one per line; use `Label|value` syntax:

```
Client|client
Next of kin|nok
Worker|worker
```

Then under **Actions After Submit**, choose **Redirect** only, and set the URL to:

```
https://example.com/feedback-[field id="relationship"]/?eu_mode=[field id="mode"]&eu_name=[field id="name"|urlencode]
```

That one line is what routes each person to their own survey. The `urlencode` filter
matters — without it a name with an apostrophe or space will break the URL.

### Making the gate look like the prototype

Elementor draws plain stacked radios. The stylesheet turns them into choice cards, and
**you do not have to add any CSS classes**. Elementor already puts
`elementor-field-group-{your field ID}` on every field, so setting the field IDs is enough:

| Field ID you set | What it gets |
|---|---|
| `relationship` | Choice cards, stacked |
| `mode` | Choice cards, two across on desktop |
| `q01_...` to `q16_...` | The rating scale |

Some Elementor versions show a *CSS Classes* box on a field's Advanced tab and some only
show Default Value, ID and Shortcode. If yours has it you can use `eu-choice` or `eu-scale`
there; if not, ignore it — the field IDs already do the work. Don't use the Advanced tab at
the top of the panel for this: that one belongs to the whole Form widget.

For the second line of text on each card, put `::` in the middle of the option:

```
Client :: I receive care and services.|client
Next of kin :: I am a family member, representative or nominated contact.|nok
Worker :: I work for the organisation.|worker
```

```
Give my name :: So we can follow up with you if you would like us to.|named
Answer anonymously :: We will not ask for any names.|anonymous
```

Before `::` is the title, after it is the hint, and after `|` is still the stored value that
goes into the redirect URL. Options without `::` are left exactly as typed.

Field labels, the name box and the Next/Back/Submit buttons need no classes — the stylesheet
targets `.elementor-form` directly. The step indicator picks up brand colours too; rename or
hide the step labels under **Steps Settings**.

**Watch for a duplicated heading** — a Heading widget above the form plus the same words in
the form's first Step description will show them twice.

> **The four pages must be Public, not Private.** A page left *Privately Published* is
> visible only to logged-in editors. Testing as an administrator it looks fine; a client
> following the link gets a 404. Check **Visibility** in the Publish box on all four.

> **Never call a query parameter `name`.** WordPress reserves it for routing: `?name=example`
> makes WordPress look for a post with the slug "example", find nothing, and return
> **Page Not Found** — even though the page is published and public. Same for `p`, `page_id`,
> `cat`, `tag`, `s`, `author` and `attachment`. Prefixing your own, as `eu_mode` and `eu_name`
> do here, avoids the whole list.

## Step 3 — Build the three survey pages

Do the client page first, then duplicate it twice and swap the question text.

> **One Form widget per page, not several.** Every field on a survey page — "completed by",
> all sixteen statements, and the comment box — goes into *the same* Form widget, in one list,
> with one submit button at the end.
>
> Each Form widget is a separate submission. Three form widgets means three unlinked rows in
> Submissions, so one person's ratings, their "completed by" answer and their comment arrive as
> three records you cannot join back together — and they have to press Send three times. It also
> breaks the progress bar and the missing-answer list, which only see one form at a time.

Field order on the client page, top to bottom:

| # | Field type | What it is |
|---|---|---|
| 1-2 | Hidden | `mode` and `name` from the gate |
| 3 | Radio | This survey was completed by *(client page only)* |
| 4-19 | Radio x 16 | The rating statements |
| 20 | Textarea | Your comments |

Set the button text once under **Buttons** in the same widget: `Submit my feedback`. Drag the
handle on any row in the Form Fields list to reorder.

The "How the ratings work" explainer is a **Text Editor** widget above the form, not a field. To
put it between fields instead, use the **HTML** field type inside the form.

### 3a. Carry the gate answers across

At the top of the form add two **Hidden** fields:

| Field ID | Value |
|---|---|
| `mode` | Dynamic tag → **Request Parameter** → key `mode` |
| `name` | Dynamic tag → **Request Parameter** → key `name` |

The Request Parameter dynamic tag is native to Elementor Pro. This is how the name
follows the respondent from the gate without them retyping it.

### 3b. The Next of Kin page only — the client's name

On `/feedback-nok/` **only**, add a Text field:

- Label: `Name of the client your feedback is about`
- Field ID: `client_name`
- Help text: `This lets us match your feedback to the right person's care. Leave blank if you would prefer to stay anonymous.`
- Required: **No** (see Step 7 for the exact rule)

### 3c. The client page only — completed by

On `/feedback-client/` only, add a Radio field:

- Label: `This survey was completed by`
- Options: `Me|self` and `A family member or representative helping me|representative`
- Required: Yes

### 3d. The 16 rating statements

Add **16 Radio fields**. For each one:

- **Label** = the statement text, word for word from `assets/surveys.js`
- **Options** (one per line):
  ```
  1|1
  2|2
  3|3
  4|4
  5|5
  N/A|na
  ```
- **Required**: Yes (N/A is always a valid answer, so this never traps anyone)
- **Inline List**: On
- **Field ID**: encode the Standards mapping here — this is the trick that saves you
  later. Use `q01_s1_1_1`, `q02_s1_1_2`, `q05_s3_3_1` and so on.

Encoding the outcome in the field ID means your CSV export arrives with the Aged Care
Quality Standards mapping already in the column headers. You never have to join it back
to the Word document.

Above the questions, add a **Text Editor** widget with the rating key (1 = Strongly
disagree … 5 = Strongly agree, and what N/A means). Respondents need it visible.

### 3e. The comment box

One **Textarea** field, ID `comments`, label `Your comments`, not required, with the
prompt from the source document as help text.

### 3f. Optional — the native progress bar

If you want a progress indicator, add **Step** fields to break the 16 statements into
four groups of four. Elementor then renders its own multi-step progress bar. It shows
"step 2 of 4" rather than the prototype's 16 ticks, but it is native and free.

## Step 4 — Make the ratings look like the prototype

All the styling lives in one file, `elementor/enableu-form.css`, installed in step 7. You do
not need to add any CSS classes: it keys off the field IDs you set in step 3d, so every ID
beginning with `q` is picked up as a rating row.

Two things it deliberately does:

- It never hides the radio with `display: none`. The input stays in the page, invisible but
  full size over its label, so keyboard and screen reader support keeps working. Using
  Elementor's native radios is in fact *better* for accessibility than the prototype's
  custom buttons.
- It uses `:focus-visible`, not `:focus`, so the ring shows for keyboard users without
  flashing on every tap.

The "fill toward the answer" effect uses `:has()`, guarded so that picking N/A does not fill
all five segments. On older browsers it degrades to selected-only highlighting, which is
perfectly usable.

## Step 5 — The thank-you pop-up

1. **Templates → Popups → Add New**. Build the thank-you message: heading
   "Thank you for your feedback", a line of body text, and a close button.
2. Publish it. In **Publish Settings**, leave the display conditions empty and set the
   trigger to none — the form will open it.
3. Back on each survey form: **Actions After Submit → add "Popup"**, then choose your
   popup and set the action to **Open Popup**.

Do this on all three survey forms.

## Step 6 — Where the answers land

On each form, **Actions After Submit → Collect Submissions**. Responses appear under
**Elementor → Submissions**, filterable by form and exportable to CSV.

Add **Email** as a second action if the quality team wants a copy in the inbox.

For the six-monthly report: export each form's CSV, and because you encoded the mapping
into the field IDs in Step 3d, the column headers already tell you which Standard and
Outcome each column belongs to.

## Step 7 — Add the four behaviours

Two files, pasted into two places.

**File 1 — the styling.** Paste `elementor/enableu-form.css` into
**Elementor → Site Settings → Custom CSS** and click Update. It replaces the shorter
snippet from step 4.

**File 2 — the behaviour.** JavaScript, hosted by Elementor Pro itself — no plugin needed.
Go to **Elementor → Custom Code** in the WordPress sidebar:

1. **Add New**, name it `EnableU feedback form`
2. Paste `elementor/enableu-form-custom-code.html` — **including the `<script>` tags**
3. Location: **Body - End**
4. **Publish**, then set conditions to **Entire Site** and Save

Entire Site is safe: the script looks for a feedback form and stops immediately if there
isn't one.

> **The script tags differ by method.** Elementor Custom Code takes raw markup, so use
> `enableu-form-custom-code.html`, which already has the tags. If you ever switch to WPCode,
> use `enableu-form.js` with Code Type *JavaScript Snippet*, which adds them for you — having
> them twice breaks it.

No Elementor Pro? The same wrapped file works in an **HTML** widget at the bottom of each
survey page, at the cost of one copy per page to keep in step.

**File 3 — one line in the pop-up.** Open the thank-you popup, drag in an **HTML** widget
below the message, and put exactly this in it:

```html
<div id="eu-readback"></div>
```

It looks empty in the editor and fills in on submit.

### Checking it worked

- A progress bar sits at the top saying "0 of 16 answered"
- Answering turns one tick magenta and the count goes up
- Submitting with gaps shows a red list of what is missing, with clickable links
- Completing and submitting lists your answers inside the pop-up

If nothing happens it is almost always one of three things: the WPCode snippet is saved
but not Active; Code Type was left as HTML so it never ran; or the rating field IDs do not
start with `q`, which is what the stylesheet keys off.

Both files are pure ASCII, so nothing can be mangled when pasting into WordPress.

## If a submission fails

Open the browser Network tab, filter `admin-ajax`, submit, then read the **Response**:

| What you see | What it means |
|---|---|
| `"errors": {"relationship": "This field is required."}` | That field arrived empty |
| `"errors": []` — empty | Nothing wrong with the data; Elementor rejected the *form* |

Empty errors means Elementor could not find the form widget in the page's **saved** data.
Two causes:

1. **You are submitting from a preview URL.** If the address has `preview_id` and
   `preview=true`, the page renders unsaved changes while the handler reads the published
   version. Press **Update**, then test the real URL.
2. **The form was placed via a shortcode inside another widget.** Not supported; the form
   widget must sit directly on the page.

## Step 8 — Check before you launch

The audience includes older clients and people with low vision, so these are worth ten
minutes each:

- [ ] Tab through a whole survey. Every rating reachable, focus ring always visible.
- [ ] Arrow keys move between the six options of one rating (native radios give you this).
- [ ] On a 320px-wide phone, no sideways scrolling, and each rating button is at
      least 44px wide.
- [ ] Submit an empty form. The error message is announced, not just coloured red.
- [ ] Check the pop-up can be closed with the keyboard.
- [ ] Amber never carries white text — it fails contrast at 1.95:1.

## What stock widgets alone cost you

These are what you lose if you stop at stock widgets. Each is recoverable with the
matching snippet above — listed so the trade is explicit at handover:

1. **The 16-tick progress spine** becomes a 4-step progress bar, or nothing.
2. **The error summary** with links to each missed statement becomes Elementor's single
   generic message. On a 16-question form this is the most noticeable loss — people have
   to hunt for what they missed.
3. **The plain-language answer read-back** in the pop-up is gone. Elementor's pop-up is
   static and cannot echo the submitted answers back.
4. **The gauge fill** depends on `:has()` support.

If those matter, the alternative is to keep the prototype as-is and embed it — put the
HTML/CSS/JS in a child theme and load it on a page template, or drop it in an HTML
widget. You keep every behaviour, but you also keep maintaining the code by hand rather
than editing questions in the Elementor UI.
