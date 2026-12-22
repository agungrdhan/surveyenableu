/* EnableU — six-monthly feedback prototype.
   Three stages: filtering questions → the matching survey → confirmation pop-up.
   No back end: submissions are kept in localStorage. The pop-up shows the respondent a
   plain-language read-back of their answers; the machine-readable payload is storage-only,
   read it from the console with:
     JSON.parse(localStorage.getItem('enableu.feedback.submissions')) */

(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var state = {
    relationship: null,       // 'client' | 'nok' | 'worker'
    nameMode: null,           // 'named' | 'anonymous'
    respondentName: '',
    clientName: '',
    completedBy: null,        // client survey only
    answers: {},              // question index -> 1..5 | 'na'
    comments: ''
  };

  var survey = null;
  var lastFocused = null;

  var NAME_MODES = [
    { value: 'named',     label: 'Give my name',     hint: 'So we can follow up with you if you would like us to.' },
    { value: 'anonymous', label: 'Answer anonymously', hint: 'We will not ask for any names.' }
  ];

  /* ── Radio groups ──────────────────────────────────────────────
     Built from buttons rather than inputs so the gauge segments and
     the choice cards can share one keyboard model: arrows move and
     select, Home/End jump to the ends, Tab leaves the group. */

  function renderChoices(container, items, selected) {
    container.innerHTML = '';
    items.forEach(function (item, i) {
      var isSel = String(item.value) === String(selected);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice' + (isSel ? ' is-selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
      btn.tabIndex = isSel || (selected == null && i === 0) ? 0 : -1;
      btn.dataset.value = item.value;
      btn.innerHTML =
        '<span class="choice__dot" aria-hidden="true"></span>' +
        '<span class="choice__text">' +
          '<span class="choice__label"></span>' +
          (item.hint ? '<span class="choice__hint"></span>' : '') +
        '</span>';
      btn.querySelector('.choice__label').textContent = item.label;
      if (item.hint) { btn.querySelector('.choice__hint').textContent = item.hint; }
      container.appendChild(btn);
    });
  }

  function wireGroup(container, onSelect) {
    container.addEventListener('click', function (e) {
      var btn = e.target.closest('[role="radio"]');
      if (btn && container.contains(btn)) { onSelect(btn.dataset.value, btn); }
    });

    container.addEventListener('keydown', function (e) {
      var keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (keys.indexOf(e.key) === -1) { return; }
      var radios = Array.prototype.slice.call(container.querySelectorAll('[role="radio"]'));
      var current = radios.indexOf(document.activeElement);
      if (current === -1) { return; }
      e.preventDefault();
      var next;
      if (e.key === 'Home') { next = 0; }
      else if (e.key === 'End') { next = radios.length - 1; }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { next = (current + 1) % radios.length; }
      else { next = (current - 1 + radios.length) % radios.length; }
      radios[next].focus();
      onSelect(radios[next].dataset.value, radios[next]);
    });
  }

  function markGroup(container, selected, selectedClass) {
    var cls = selectedClass || 'is-selected';
    Array.prototype.forEach.call(container.querySelectorAll('[role="radio"]'), function (btn) {
      var isSel = String(btn.dataset.value) === String(selected);
      btn.classList.toggle(cls, isSel);
      btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
      btn.tabIndex = isSel ? 0 : -1;
    });
    if (selected == null) {
      var first = container.querySelector('[role="radio"]');
      if (first) { first.tabIndex = 0; }
    }
  }

  function showError(el, show) {
    if (el) { el.hidden = !show; }
  }

  /* ── Stage 1: filtering questions ──────────────────────────── */

  function initGate() {
    renderChoices($('relationshipChoices'), RELATIONSHIPS, state.relationship);
    wireGroup($('relationshipChoices'), function (value) {
      state.relationship = value;
      markGroup($('relationshipChoices'), value);
      showError($('relationshipError'), false);
    });

    renderChoices($('nameModeChoices'), NAME_MODES, state.nameMode);
    wireGroup($('nameModeChoices'), function (value) {
      state.nameMode = value;
      markGroup($('nameModeChoices'), value);
      showError($('nameModeError'), false);
      syncNameFields();
    });

    $('toStep2').addEventListener('click', function () {
      if (!state.relationship) {
        showError($('relationshipError'), true);
        $('relationshipChoices').querySelector('[role="radio"]').focus();
        return;
      }
      $('gateStep1').hidden = true;
      $('gateStep2').hidden = false;
      syncNameFields();
      $('nameHeading').focus();
      $('nameHeading').scrollIntoView({ block: 'start' });
    });

    $('backToStep1').addEventListener('click', function () {
      $('gateStep2').hidden = true;
      $('gateStep1').hidden = false;
      $('gateHeading').focus();
    });

    $('toSurvey').addEventListener('click', validateGate);

    ['respondentName', 'clientName'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        this.classList.remove('is-invalid');
        showError($(id + 'Error'), false);
      });
    });

    $('gateHeading').tabIndex = -1;
    $('nameHeading').tabIndex = -1;
  }

  /* Next of kin is the only path that needs the client's name, and only
     when they have chosen to identify themselves. */
  function syncNameFields() {
    var named = state.nameMode === 'named';
    var isNok = state.relationship === 'nok';

    $('namedFields').hidden = !named;
    $('anonNote').hidden = state.nameMode !== 'anonymous';
    $('clientNameRow').hidden = !(named && isNok);

    $('nameLede').textContent = isNok
      ? 'Give your name so we can match your feedback to the right client, or answer anonymously. Anonymous responses count exactly the same.'
      : 'Give your name so we can follow up, or answer anonymously. Anonymous responses count exactly the same.';
  }

  function validateGate() {
    var ok = true;

    if (!state.nameMode) {
      showError($('nameModeError'), true);
      ok = false;
    }

    if (state.nameMode === 'named') {
      var name = $('respondentName').value.trim();
      if (!name) {
        $('respondentName').classList.add('is-invalid');
        showError($('respondentNameError'), true);
        ok = false;
      }
      if (state.relationship === 'nok') {
        var client = $('clientName').value.trim();
        if (!client) {
          $('clientName').classList.add('is-invalid');
          showError($('clientNameError'), true);
          ok = false;
        }
      }
    }

    if (!ok) {
      var firstBad = $('gateStep2').querySelector('.is-invalid, .error:not([hidden])');
      if (firstBad) { firstBad.scrollIntoView({ block: 'center' }); }
      return;
    }

    state.respondentName = state.nameMode === 'named' ? $('respondentName').value.trim() : '';
    state.clientName = (state.nameMode === 'named' && state.relationship === 'nok')
      ? $('clientName').value.trim() : '';

    openSurvey();
  }

  /* ── Stage 2: the survey ───────────────────────────────────── */

  function openSurvey() {
    var match = RELATIONSHIPS.filter(function (r) { return r.value === state.relationship; })[0];
    survey = SURVEYS[match.survey];

    $('surveyAudience').textContent = survey.audience;
    $('surveyHeading').textContent = survey.title;
    $('surveyIntro').textContent = survey.intro;
    $('commentPrompt').textContent = survey.commentPrompt;
    $('respondentSummary').textContent = respondentLine();

    renderScaleLegend();
    renderCompletedBy();
    renderQuestions();
    buildSpine();
    updateProgress();

    $('stageGate').hidden = true;
    $('stageSurvey').hidden = false;
    $('spine').hidden = false;
    window.scrollTo(0, 0);
    $('surveyHeading').tabIndex = -1;
    $('surveyHeading').focus();
  }

  function respondentLine() {
    if (state.nameMode === 'anonymous') { return 'Answering anonymously — no names recorded.'; }
    if (state.relationship === 'nok') {
      return 'Answering as ' + state.respondentName + ', about ' + state.clientName + '.';
    }
    return 'Answering as ' + state.respondentName + '.';
  }

  function renderScaleLegend() {
    var ol = $('scaleLegend');
    ol.innerHTML = '';
    SCALE.forEach(function (s) {
      var li = document.createElement('li');
      li.innerHTML = '<b></b><span></span>';
      li.querySelector('b').textContent = s.value;
      li.querySelector('span').textContent = s.label;
      ol.appendChild(li);
    });
  }

  function renderCompletedBy() {
    var field = $('completedByField');
    if (!survey.completedBy) { field.hidden = true; return; }
    field.hidden = false;
    $('completedByLegend').textContent = survey.completedBy.legend;
    renderChoices($('completedByChoices'), survey.completedBy.options, state.completedBy);
    if (!$('completedByChoices').dataset.wired) {
      wireGroup($('completedByChoices'), function (value) {
        state.completedBy = value;
        markGroup($('completedByChoices'), value);
        showError($('completedByError'), false);
        $('completedByField').classList.remove('is-invalid');
      });
      $('completedByChoices').dataset.wired = '1';
    }
  }

  function renderQuestions() {
    var list = $('questions');
    list.innerHTML = '';

    survey.questions.forEach(function (q, i) {
      var n = i + 1;
      var li = document.createElement('li');
      li.className = 'q';
      li.id = 'q' + n;

      var pad = n < 10 ? '0' + n : String(n);
      li.innerHTML =
        '<span class="q__num" aria-hidden="true">' + pad + '</span>' +
        '<div class="q__body">' +
          '<p class="q__text" id="qt' + n + '"></p>' +
          '<div class="gauge">' +
            '<div class="gauge__track" role="radiogroup" aria-labelledby="qt' + n + '" aria-required="true" data-index="' + i + '"></div>' +
            '<p class="gauge__ends" aria-hidden="true">' +
              '<span><i>1 · </i>Strongly disagree</span>' +
              '<span><i>5 · </i>Strongly agree</span>' +
            '</p>' +
            '<p class="q__answer" id="qa' + n + '" role="status" aria-live="polite"></p>' +
          '</div>' +
        '</div>';

      li.querySelector('.q__text').textContent = q.text;

      var track = li.querySelector('.gauge__track');
      SCALE.forEach(function (s, idx) {
        track.appendChild(makeSegment(s.value, String(s.value), s.label, idx === 0));
      });
      track.appendChild(makeSegment(NA.value, 'N/A', NA.label, false, 'gauge__na'));

      wireGroup(track, function (value) {
        setAnswer(i, value);
      });

      list.appendChild(li);
    });
  }

  function makeSegment(value, text, label, focusable, extraClass) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg' + (extraClass ? ' ' + extraClass : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.setAttribute('aria-label', label);
    b.tabIndex = focusable ? 0 : -1;
    b.dataset.value = value;
    b.textContent = text;
    return b;
  }

  function setAnswer(index, value) {
    state.answers[index] = value === 'na' ? 'na' : Number(value);
    paintQuestion(index);
    updateProgress();
  }

  /* Segments up to the chosen value tint, so a completed page shows the
     shape of the answers at a glance. Hue is never used to encode rating. */
  function paintQuestion(index) {
    var n = index + 1;
    var li = $('q' + n);
    var value = state.answers[index];
    var segs = Array.prototype.slice.call(li.querySelectorAll('.seg'));

    segs.forEach(function (seg) {
      var v = seg.dataset.value;
      var isSel = String(v) === String(value);
      var isFilled = value !== 'na' && v !== 'na' && Number(v) < Number(value);
      seg.classList.toggle('is-selected', isSel);
      seg.classList.toggle('is-filled', isFilled);
      seg.setAttribute('aria-checked', isSel ? 'true' : 'false');
      seg.tabIndex = isSel ? 0 : -1;
    });

    if (value === undefined) {
      segs[0].tabIndex = 0;
      $('qa' + n).textContent = '';
    } else {
      $('qa' + n).textContent = value === 'na'
        ? NA.label
        : value + ' · ' + SCALE[value - 1].label;
    }

    li.classList.toggle('is-answered', value !== undefined);
    li.classList.remove('is-invalid');
  }

  function buildSpine() {
    var ticks = $('spineTicks');
    ticks.innerHTML = '';
    survey.questions.forEach(function () {
      var t = document.createElement('span');
      t.className = 'tick';
      ticks.appendChild(t);
    });
  }

  function updateProgress() {
    var total = survey.questions.length;
    var ticks = $('spineTicks').children;
    var done = 0;
    for (var i = 0; i < total; i++) {
      var answered = state.answers[i] !== undefined;
      if (answered) { done++; }
      ticks[i].classList.toggle('is-answered', answered);
      if (answered) { ticks[i].classList.remove('is-missing'); }
    }
    $('spineCount').textContent = done + ' of ' + total + ' answered';
  }

  /* ── Validation and submission ─────────────────────────────── */

  function validateSurvey() {
    var problems = [];

    if (survey.completedBy && !state.completedBy) {
      showError($('completedByError'), true);
      problems.push({ href: '#completedByChoices', text: 'Say who completed this survey' });
    }

    survey.questions.forEach(function (q, i) {
      if (state.answers[i] === undefined) {
        var n = i + 1;
        $('q' + n).classList.add('is-invalid');
        $('spineTicks').children[i].classList.add('is-missing');
        problems.push({ href: '#q' + n, text: 'Statement ' + n + ' — ' + shorten(q.text) });
      }
    });

    return problems;
  }

  /* Sixteen full statements makes a wall of red. Trim each one and cap the
     list, so the summary stays a way in rather than a scolding. */
  function shorten(text) {
    if (text.length <= 64) { return text; }
    var cut = text.slice(0, 64);
    return cut.slice(0, cut.lastIndexOf(' ')) + '…';
  }

  var MAX_LISTED = 6;

  function showSummary(problems) {
    var box = $('errorSummary');
    var list = $('errorSummaryList');
    list.innerHTML = '';

    $('errorSummaryTitle').textContent = problems.length === 1
      ? 'One answer is still needed before you can submit'
      : problems.length + ' answers are still needed before you can submit';

    problems.slice(0, MAX_LISTED).forEach(function (p) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = p.href;
      a.textContent = p.text;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var target = document.querySelector(p.href);
        target.scrollIntoView({ block: 'center' });
        var focusable = target.querySelector('[role="radio"]') || target;
        focusable.focus();
      });
      li.appendChild(a);
      list.appendChild(li);
    });

    if (problems.length > MAX_LISTED) {
      var more = document.createElement('li');
      more.className = 'is-more';
      more.textContent = 'and ' + (problems.length - MAX_LISTED) + ' more further down the page';
      list.appendChild(more);
    }

    box.hidden = false;
    box.focus();
    box.scrollIntoView({ block: 'center' });
  }

  function buildPayload() {
    var now = new Date();
    return {
      reference: reference(now),
      submittedAt: now.toISOString(),
      organisation: ORG.name,
      cycle: ORG.cycle,
      survey: { key: survey.key, title: survey.title },
      respondent: {
        relationship: state.relationship,
        anonymous: state.nameMode === 'anonymous',
        name: state.respondentName || null,
        clientName: state.clientName || null,
        completedBy: state.completedBy || null
      },
      /* `outcome` travels with every answer so results can be reported by
         Standard and Outcome without re-joining to the source document. */
      answers: survey.questions.map(function (q, i) {
        return {
          number: i + 1,
          question: q.text,
          outcome: q.outcome,
          rating: state.answers[i] === 'na' ? null : state.answers[i],
          notApplicable: state.answers[i] === 'na'
        };
      }),
      comments: state.comments || null
    };
  }

  /* The site has no monospace face, so the reference is set in Quicksand like
     everything else. Ambiguous characters are left out of the alphabet instead,
     which keeps it readable over the phone without a second typeface. */
  var REF_ALPHABET = 'ABCDEFGHJKLMNPQRTUVWXY2346789';

  function reference(date) {
    var stamp = date.toISOString().slice(0, 10).replace(/-/g, '');
    var rand = '';
    for (var i = 0; i < 4; i++) {
      rand += REF_ALPHABET.charAt(Math.floor(Math.random() * REF_ALPHABET.length));
    }
    return 'FB-' + stamp + '-' + rand;
  }

  function save(payload) {
    try {
      var key = 'enableu.feedback.submissions';
      var all = JSON.parse(window.localStorage.getItem(key) || '[]');
      all.push(payload);
      window.localStorage.setItem(key, JSON.stringify(all));
    } catch (err) {
      /* Private browsing blocks storage; the prototype still confirms. */
    }
  }

  function initSurveyForm() {
    $('comments').addEventListener('input', function () {
      state.comments = this.value.trim();
    });

    $('surveyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var problems = validateSurvey();
      if (problems.length) { showSummary(problems); return; }

      $('errorSummary').hidden = true;
      var payload = buildPayload();
      save(payload);
      openModal(payload);
    });

    $('startOver').addEventListener('click', reset);
  }

  /* ── Stage 3: confirmation pop-up ──────────────────────────── */

  /* iOS Safari scrolls the page behind a fixed overlay unless the body is
     pinned, so the offset is stored and restored around the lock. */
  var lockedScroll = 0;

  function lockScroll() {
    lockedScroll = window.scrollY;
    document.body.style.setProperty('--locked-top', -lockedScroll + 'px');
    document.body.classList.add('is-locked');
  }

  function unlockScroll() {
    document.body.classList.remove('is-locked');
    document.body.style.removeProperty('--locked-top');
    window.scrollTo(0, lockedScroll);
  }

  function openModal(payload) {
    lastFocused = document.activeElement;

    var rows = [
      ['Reference', payload.reference],
      ['You answered as', survey.audience],
      ['Submitted', new Date(payload.submittedAt).toLocaleString('en-AU', {
        day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'
      })],
      ['From', payload.respondent.anonymous ? 'Anonymous' : payload.respondent.name]
    ];
    if (payload.respondent.clientName) { rows.push(['About', payload.respondent.clientName]); }

    var dl = $('receipt');
    dl.innerHTML = '';
    rows.forEach(function (r) {
      var wrap = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = r[0];
      dd.textContent = r[1];
      /* The reference gets extra letter-spacing — it is a code people read
         back to us over the phone. */
      if (r[0] === 'Reference') { dd.className = 'is-code'; }
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      dl.appendChild(wrap);
    });

    renderSummary();
    $('summary').hidden = true;
    $('viewAnswers').textContent = 'See my answers';

    $('overlay').hidden = false;
    lockScroll();
    $('modalClose').focus();
  }

  /* The read-back a respondent sees. Same words they chose on the form, so
     nothing needs decoding. The machine-readable payload stays in storage. */
  function renderSummary() {
    var list = $('summaryList');
    list.innerHTML = '';

    survey.questions.forEach(function (q, i) {
      var value = state.answers[i];
      var li = document.createElement('li');

      var question = document.createElement('p');
      question.className = 'summary__q';
      question.textContent = q.text;

      var answer = document.createElement('p');
      answer.className = 'summary__a' + (value === 'na' ? ' is-na' : '');
      answer.textContent = value === 'na'
        ? 'Not applicable, or you did not know'
        : value + ' · ' + SCALE[value - 1].label;

      li.appendChild(question);
      li.appendChild(answer);
      list.appendChild(li);
    });

    var hasComment = Boolean(state.comments);
    $('summaryComment').hidden = !hasComment;
    if (hasComment) { $('summaryCommentText').textContent = state.comments; }
  }

  function closeModal() {
    $('overlay').hidden = true;
    unlockScroll();
    if (lastFocused) { lastFocused.focus(); }
  }

  function initModal() {
    $('modalClose').addEventListener('click', function () {
      closeModal();
      reset();
    });

    $('viewAnswers').addEventListener('click', function () {
      var box = $('summary');
      box.hidden = !box.hidden;
      this.textContent = box.hidden ? 'See my answers' : 'Hide my answers';
      /* preventScroll keeps the pop-up where it is. Without it the modal jumps
         down to the summary and pushes Done off a short landscape screen. */
      if (!box.hidden) { box.focus({ preventScroll: true }); }
    });

    document.addEventListener('keydown', function (e) {
      if ($('overlay').hidden) { return; }
      if (e.key === 'Escape') { closeModal(); reset(); return; }
      if (e.key !== 'Tab') { return; }

      var focusables = $('modal').querySelectorAll('button, [tabindex="0"]');
      var items = Array.prototype.filter.call(focusables, function (el) { return el.offsetParent !== null; });
      if (!items.length) { return; }
      var first = items[0];
      var last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function reset() {
    state.relationship = null;
    state.nameMode = null;
    state.respondentName = '';
    state.clientName = '';
    state.completedBy = null;
    state.answers = {};
    state.comments = '';
    survey = null;

    $('respondentName').value = '';
    $('clientName').value = '';
    $('comments').value = '';
    ['respondentName', 'clientName'].forEach(function (id) {
      $(id).classList.remove('is-invalid');
      showError($(id + 'Error'), false);
    });
    showError($('relationshipError'), false);
    showError($('nameModeError'), false);
    showError($('completedByError'), false);
    $('errorSummary').hidden = true;

    markGroup($('relationshipChoices'), null);
    markGroup($('nameModeChoices'), null);
    syncNameFields();

    $('stageSurvey').hidden = true;
    $('spine').hidden = true;
    $('gateStep2').hidden = true;
    $('gateStep1').hidden = false;
    $('stageGate').hidden = false;
    lockedScroll = 0;
    window.scrollTo(0, 0);
    $('gateHeading').focus();
  }

  initGate();
  initSurveyForm();
  initModal();
})();
