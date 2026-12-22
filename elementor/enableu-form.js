/* ============================================================
   EnableU - six-monthly feedback form
   Add-on behaviour for the Elementor form.

   Paste this into WPCode as a JavaScript Snippet (no <script> tags),
   set to "Site Wide Footer", and activate it.

   It does four things:
     1. Makes the client's name required for named next of kin
     2. Adds a progress bar, one tick per statement
     3. Replaces the generic error with a list of what was missed
     4. Shows the respondent their answers in the thank-you pop-up

   Nothing here runs unless it finds a feedback form on the page, so it
   is safe to load site wide. If any part cannot find what it expects it
   stops quietly and leaves a plain working form behind.
   ============================================================ */

(function () {
  'use strict';

  /* ---- Everything this file assumes about Elementor, in one place ----
     If an Elementor update ever breaks this script, the fix is almost
     certainly a one-line change in here. */
  var EU = {
    form:     '.elementor-form',

    /* No CSS classes needed. Elementor adds elementor-field-group-{field ID}
       to every field, so these match the IDs used in the guide. If your
       Elementor does have a CSS Classes box, eu-scale and eu-choice still
       work too. */
    scale:    '.eu-scale, [class*="elementor-field-group-q"]',
    choice:   '.eu-choice, .elementor-field-group-relationship, .elementor-field-group-mode, .elementor-field-group-completed_by',

    subgroup: '.elementor-field-subgroup',
    readback: '#eu-readback',           // the div you added inside the pop-up

    /* Where "Start over" sends people: the gate page. Change this if the
       gate ever moves. */
    gate: '/feedback-form/',
    fieldName: function (id) { return '[name="form_fields[' + id + ']"]'; }
  };

  var SCALE_WORDS = {
    '1': 'Strongly disagree',
    '2': 'Disagree',
    '3': 'Neutral',
    '4': 'Agree',
    '5': 'Strongly agree',
    'na': 'Not applicable, or you did not know'
  };

  var lastAnswers = null;   // captured at submit, read when the pop-up opens

  /* ---- Small helpers ---------------------------------------------- */

  function ready(fn) {
    if (document.readyState !== 'loading') { fn(); }
    else { document.addEventListener('DOMContentLoaded', fn); }
  }

  function list(root, selector) {
    return Array.prototype.slice.call(root.querySelectorAll(selector));
  }

  function ratingRows(form) {
    return list(form, EU.scale);
  }

  function isAnswered(row) {
    return !!row.querySelector('input[type="radio"]:checked');
  }

  /* Reads the question wording straight off the page, so it always
     matches whatever you typed into Elementor. */
  function questionText(row) {
    var label = row.querySelector('label');
    if (!label) { return ''; }
    return label.textContent.replace(/\s*\*\s*$/, '').trim();
  }

  function findForm() {
    var forms = list(document, EU.form);
    for (var i = 0; i < forms.length; i++) {
      if (forms[i].querySelector(EU.scale)) { return forms[i]; }
    }
    return null;
  }


  /* Is this the "answer anonymously" choice?

     Reads the option's value first, and falls back to its visible text.
     That way it keeps working whether the option was written as
     "Answer anonymously|anonymous" or just "Answer anonymously" - a
     missing |value is the easiest thing in the world to leave off in
     the Elementor options box. */
  function looksAnonymous(text) {
    return String(text || '').toLowerCase().indexOf('anon') !== -1;
  }

  function optionIsAnonymous(radio) {
    if (!radio) { return false; }
    if (looksAnonymous(radio.value)) { return true; }
    var label = radio.nextElementSibling;
    return !!label && looksAnonymous(label.textContent);
  }

  /* Is this the "next of kin" relationship? Same tolerance: the value first,
     then the visible text, so it works whether the option was written as
     "Next of kin|nok" or just "Next of kin". */
  function looksNextOfKin(text) {
    var t = String(text || '').toLowerCase();
    return t.indexOf('nok') !== -1 || t.indexOf('next of kin') !== -1;
  }

  function optionIsNextOfKin(radio) {
    if (!radio) { return false; }
    if (looksNextOfKin(radio.value)) { return true; }
    var label = radio.nextElementSibling;
    return !!label && looksNextOfKin(label.textContent);
  }

  /* ================================================================
     1. The client's name, required only for named next of kin
     ================================================================ */
  function clientNameRule() {
    var field = document.querySelector(EU.fieldName('client_name'));
    if (!field) { return; }                       // not the next of kin page

    /* Read eu_mode. WordPress reserves several query-string names for its own
       routing - "name" is one, and using it makes WordPress hunt for a post
       with that slug and return 404 - so the gate passes eu_mode and eu_name.
       "mode" is still accepted for anyone who set this up earlier. */
    /* The gate handles its own client-name field in nameFieldRule; this is
       only for a survey page, where mode arrives in the URL rather than as
       a set of radios. */
    if (document.querySelector('input[type="radio"][name="form_fields[mode]"]')) { return; }

    var params = new URLSearchParams(window.location.search);
    var mode = params.get('eu_mode') || params.get('mode');
    if (!mode || looksAnonymous(mode)) { return; } // anonymous, leave it optional

    field.required = true;
    field.setAttribute('aria-required', 'true');

    var group = field.closest('.elementor-field-group');
    var label = group && group.querySelector('label');
    if (label && label.textContent.indexOf('*') === -1) {
      label.textContent = label.textContent.trim() + ' *';
    }
  }

  /* ================================================================
     2. Progress bar, one tick per statement
     ================================================================ */
  function progressBar(form, rows) {
    if (!rows.length) { return; }

    var bar = document.createElement('div');
    bar.className = 'eu-spine';
    bar.innerHTML =
      '<div class="eu-spine__ticks"></div>' +
      '<p class="eu-spine__count" role="status" aria-live="polite"></p>';

    var ticks = bar.querySelector('.eu-spine__ticks');
    rows.forEach(function () {
      var t = document.createElement('span');
      t.className = 'eu-tick';
      ticks.appendChild(t);
    });

    form.parentNode.insertBefore(bar, form);

    function update() {
      var done = 0;
      rows.forEach(function (row, i) {
        var answered = isAnswered(row);
        if (answered) { done++; }
        ticks.children[i].classList.toggle('is-answered', answered);
        if (answered) { ticks.children[i].classList.remove('is-missing'); }
      });
      bar.querySelector('.eu-spine__count').textContent =
        done + ' of ' + rows.length + ' answered';
    }

    form.addEventListener('change', update);
    update();
    return { update: update, ticks: ticks };
  }

  /* ================================================================
     3. A list of what was missed, instead of one generic message
     ================================================================ */
  function errorSummary(form, rows, spine) {
    var box = document.createElement('div');
    box.className = 'eu-errors';
    box.setAttribute('role', 'alert');
    box.setAttribute('tabindex', '-1');
    box.hidden = true;
    form.parentNode.insertBefore(box, form);

    /* Elementor and the browser both validate too. We turn off the browser's
       own pop-up so this list can be shown instead. Elementor still checks
       everything on the server, so nothing can slip through if this fails. */
    form.setAttribute('novalidate', 'novalidate');

    function missingFields() {
      var missing = [];

      rows.forEach(function (row, i) {
        if (!isAnswered(row)) {
          missing.push({ target: row, text: 'Statement ' + (i + 1) + ' - ' + shorten(questionText(row)) });
        }
      });

      /* Any other required field left empty - "completed by", the client's name. */
      list(form, '[required]').forEach(function (field) {
        if (field.closest(EU.scale)) { return; }            // already counted above
        var group = field.closest('.elementor-field-group');
        if (!group || missing.some(function (m) { return m.target === group; })) { return; }

        var empty = (field.type === 'radio' || field.type === 'checkbox')
          ? !group.querySelector('input:checked')
          : !field.value.trim();

        if (empty) {
          var label = group.querySelector('label');
          missing.push({
            target: group,
            text: label ? label.textContent.replace(/\s*\*\s*$/, '').trim() : 'A required answer'
          });
        }
      });

      return missing;
    }

    function shorten(text) {
      if (text.length <= 64) { return text; }
      var cut = text.slice(0, 64);
      return cut.slice(0, cut.lastIndexOf(' ')) + '\u2026';
    }

    function show(missing) {
      box.innerHTML = '';

      var title = document.createElement('p');
      title.className = 'eu-errors__title';
      title.textContent = missing.length === 1
        ? 'One answer is still needed before you can submit'
        : missing.length + ' answers are still needed before you can submit';
      box.appendChild(title);

      var ul = document.createElement('ul');
      missing.slice(0, 6).forEach(function (m) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#';
        a.textContent = m.text;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          m.target.scrollIntoView({ block: 'center' });
          var focusable = m.target.querySelector('input, textarea, select');
          if (focusable) { focusable.focus(); }
        });
        li.appendChild(a);
        ul.appendChild(li);
      });

      if (missing.length > 6) {
        var more = document.createElement('li');
        more.className = 'is-more';
        more.textContent = 'and ' + (missing.length - 6) + ' more further down the page';
        ul.appendChild(more);
      }

      box.appendChild(ul);
      box.hidden = false;
      box.focus();
      box.scrollIntoView({ block: 'center' });

      rows.forEach(function (row, i) {
        var bad = !isAnswered(row);
        row.classList.toggle('eu-missing', bad);
        if (spine && spine.ticks) { spine.ticks.children[i].classList.toggle('is-missing', bad); }
      });
    }

    /* Listening on the document during the capture phase means this runs
       before Elementor's own submit handler gets the event. */
    document.addEventListener('submit', function (e) {
      if (e.target !== form) { return; }

      var missing = missingFields();
      if (!missing.length) {
        box.hidden = true;
        rows.forEach(function (row) { row.classList.remove('eu-missing'); });
        rememberAnswers(rows);
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      show(missing);
    }, true);
  }

  /* ================================================================
     4. Show the answers back in the thank-you pop-up
     ================================================================ */
  function rememberAnswers(rows) {
    lastAnswers = rows.map(function (row) {
      var checked = row.querySelector('input[type="radio"]:checked');
      return {
        question: questionText(row),
        answer: checked ? (SCALE_WORDS[checked.value] || checked.value) : '',
        value: checked ? checked.value : ''
      };
    });
  }

  function renderReadback() {
    if (!lastAnswers) { return; }

    /* The pop-up may take a moment to appear, so look a few times. */
    var tries = 0;
    (function attempt() {
      var target = document.querySelector(EU.readback);
      if (!target) {
        if (++tries < 10) { setTimeout(attempt, 150); }
        return;
      }

      target.innerHTML = '';
      var heading = document.createElement('p');
      heading.className = 'eu-readback__title';
      heading.textContent = 'What you told us';
      target.appendChild(heading);

      var ul = document.createElement('ul');
      ul.className = 'eu-readback__list';

      lastAnswers.forEach(function (a) {
        if (!a.question) { return; }
        var li = document.createElement('li');

        var q = document.createElement('p');
        q.className = 'eu-readback__q';
        q.textContent = a.question;

        var ans = document.createElement('p');
        ans.className = 'eu-readback__a' + (a.value === 'na' ? ' is-na' : '');
        ans.textContent = a.value === 'na'
          ? a.answer
          : (a.value ? a.value + ' \u00B7 ' + a.answer : 'Not answered');

        li.appendChild(q);
        li.appendChild(ans);
        ul.appendChild(li);
      });

      target.appendChild(ul);
    })();
  }


  /* ================================================================
     5. Two-line choice cards on the gate form

     Elementor gives each radio option a single line of text. Writing the
     option as  "Client :: I receive care and services.|client"  lets this
     split it into a bold title and a quieter hint underneath.
     Options without a :: are left exactly as they are.
     ================================================================ */
  function choiceCards() {
    var labels = [];
    list(document, EU.choice).forEach(function (group) {
      labels = labels.concat(list(group, '.elementor-field-option label'));
    });

    labels.forEach(function (label) {
      var raw = label.textContent;
      var at = raw.indexOf('::');
      if (at === -1) { return; }

      var title = raw.slice(0, at).trim();
      var hint = raw.slice(at + 2).trim();
      if (!title || !hint) { return; }

      var wrap = document.createElement('span');
      wrap.className = 'eu-choice__text';

      var t = document.createElement('span');
      t.className = 'eu-choice__label';
      t.textContent = title;

      var h = document.createElement('span');
      h.className = 'eu-choice__hint';
      h.textContent = hint;

      wrap.appendChild(t);
      wrap.appendChild(h);

      label.textContent = '';
      label.appendChild(wrap);
    });
  }


  /* ================================================================
     6. The name box on the gate, shown only when it is wanted

     Elementor cannot show or hide a field based on another answer, so
     this does it: the name box appears for "Give my name" and is
     hidden for "Answer anonymously".

     Switching to anonymous also CLEARS anything already typed. Someone
     who types their name and then changes their mind must not have that
     name submitted anyway.

     This only runs where "mode" is a real set of radio buttons, which
     is the gate page. On the survey pages "mode" is a hidden field
     carrying the answer across, and this leaves it alone.
     ================================================================ */
  function nameFieldRule() {
    var radios = list(document, 'input[type="radio"][name="form_fields[mode]"]');
    if (!radios.length) { return; }                 // not the gate page

    var group = document.querySelector('.elementor-field-group-name');
    if (!group) { return; }

    var input = group.querySelector('input, textarea');
    if (!input || input.type === 'hidden') { return; }

    /* The note goes INSIDE the mode field group, not beside it.

       Elementor's multi-step forms work out where each step begins and ends
       by walking the direct children of the fields wrapper. Inserting a
       foreign element among those children shifts that walk, and the step
       containing the submit button stops behaving. Nesting the note inside
       an existing group leaves the wrapper's child list untouched. */
    var modeGroup = radios[0].closest('.elementor-field-group');
    if (!modeGroup) { return; }

    /* The client's name is asked for on the gate only when a next of kin has
       chosen to identify themselves. A client or a worker never sees it, and
       neither does anyone answering anonymously. */
    var relRadios = list(document, 'input[type="radio"][name="form_fields[relationship]"]');
    var clientInput = document.querySelector(EU.fieldName('client_name'));
    if (clientInput && clientInput.type === 'hidden') { clientInput = null; }
    var clientGroup = clientInput ? clientInput.closest('.elementor-field-group') : null;

    var note = document.createElement('p');
    note.className = 'eu-note';
    note.hidden = true;
    note.textContent = 'You will not be asked for any names. Nothing in this survey identifies you.';
    modeGroup.appendChild(note);

    /* If the field was marked Required in Elementor, hiding it would leave a
       required-but-empty field in the form and the browser would refuse to
       submit, with nothing on screen to explain why. So the requirement is
       lifted while hidden and restored when shown.

       IMPORTANT: this only lifts the BROWSER's check. Elementor validates
       again on the server against its own saved field settings, which no
       script can change. So "Your full name" must be set to Required = No in
       Elementor itself, or every anonymous submission is rejected with
       "Your submission failed because of an error."

       Set it to No there, and this supplies the requirement instead: the
       browser enforces a name from anyone who chose to give one, and asks
       nothing of anyone answering anonymously. That is the conditional
       requirement Elementor cannot express on its own. */

    function sync() {
      var chosen = document.querySelector('input[type="radio"][name="form_fields[mode]"]:checked');
      var anonymous = optionIsAnonymous(chosen);
      var named = !!chosen && !anonymous;

      group.hidden = !named;
      note.hidden = !anonymous;

      if (named) {
        /* Choosing "Give my name" and then leaving it blank is a contradiction,
           so the browser asks for it. Elementor's own Required stays off. */
        input.required = true;
      } else {
        input.required = false;
        input.value = '';
      }

      if (clientGroup) {
        var rel = document.querySelector(
          'input[type="radio"][name="form_fields[relationship]"]:checked');
        var wantsClient = named && optionIsNextOfKin(rel);

        clientGroup.hidden = !wantsClient;
        clientInput.required = wantsClient;
        if (!wantsClient) { clientInput.value = ''; }
      }
    }

    radios.forEach(function (r) { r.addEventListener('change', sync); });
    relRadios.forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  }


  /* ================================================================
     7. The "answering as" banner on a survey page

     Reads what the gate carried across and says it back, so the person
     can see whether they are named or anonymous before they start. On
     the next-of-kin page it also names the client, updating as they
     type it.

     The name arrives from a query string, so it is written with
     textContent and never innerHTML - a name is untrusted input.
     ================================================================ */
  function respondentBanner(form) {
    var params = new URLSearchParams(window.location.search);

    function fieldValue(id) {
      var el = document.querySelector(EU.fieldName(id));
      return el && el.value ? el.value.trim() : '';
    }

    /* Prefer the hidden field, since that is what actually gets recorded.
       The field may be called mode/name or eu_mode/eu_name depending on how
       it was set up; both are read. */
    var mode = fieldValue('mode') || fieldValue('eu_mode') ||
               params.get('eu_mode') || params.get('mode') || '';
    var name = fieldValue('name') || fieldValue('eu_name') ||
               params.get('eu_name') || params.get('name') || '';

    var anonymous = looksAnonymous(mode) || (!mode && !name);

    var banner = document.createElement('p');
    banner.className = 'eu-respondent';
    form.parentNode.insertBefore(banner, form);

    var clientField = document.querySelector(EU.fieldName('client_name'));

    function render() {
      if (anonymous || !name) {
        banner.textContent = 'Answering anonymously \u2014 no names recorded.';
        return;
      }
      var client = clientField && clientField.value ? clientField.value.trim() : '';
      banner.textContent = client
        ? 'Answering as ' + name + ', about ' + client + '.'
        : 'Answering as ' + name + '.';
    }

    if (clientField) { clientField.addEventListener('input', render); }
    render();
  }


  /* ================================================================
     8. Start over

     Sits beside the submit button and returns to the gate, so someone
     who picked the wrong relationship does not have to hunt for the
     page. It asks first if there is anything to lose - sixteen answers
     is several minutes of work, and the button sits right next to
     Submit.
     ================================================================ */
  function startOverButton(form, rows) {
    var submit = form.querySelector('button[type="submit"], input[type="submit"]');
    if (!submit) { return; }

    var holder = submit.parentNode;
    if (!holder) { return; }

    var btn = document.createElement('button');
    btn.type = 'button';                       // never submits
    btn.className = 'elementor-button eu-startover';
    btn.textContent = 'Start over';

    btn.addEventListener('click', function () {
      var answered = rows.filter(isAnswered).length;

      if (answered) {
        var msg = answered === 1
          ? 'Start over? Your answer on this page will be cleared.'
          : 'Start over? Your ' + answered + ' answers on this page will be cleared.';
        if (!window.confirm(msg)) { return; }
      }

      form.reset();
      window.location.href = EU.gate;
    });

    /* Before the submit button, so it sits on the left. Keeping it first in
       the markup too means the keyboard tab order matches what is on screen
       rather than jumping about. */
    holder.insertBefore(btn, submit);
  }

  /* ================================================================
     Start everything
     ================================================================ */
  ready(function () {
    /* If this file somehow loads twice - Custom Code plus an HTML widget,
       say - run only the first time. Otherwise you get two progress bars
       and two sets of validation. */
    if (window.__euFeedbackReady) { return; }
    window.__euFeedbackReady = true;

    choiceCards();
    nameFieldRule();
    clientNameRule();

    var form = findForm();
    if (!form) { return; }              // no feedback form here, nothing to do

    /* Inserted first so it sits above the progress bar. */
    respondentBanner(form);

    var rows = ratingRows(form);
    var spine = progressBar(form, rows);
    errorSummary(form, rows, spine);
    startOverButton(form, rows);

    if (window.jQuery) {
      window.jQuery(document).on('submit_success', function () {
        renderReadback();
      });
    }
  });
})();
