/* Entry point: builds the setup screen and wires user events to the Session. */
(function () {
  'use strict';

  const bank = window.QUESTION_BANK;
  const $ = UI.$;
  const TYPES = [
    { id: 'mcq', label: 'Multiple choice' },
    { id: 'tf', label: 'True / False' }
  ];

  let session = null;

  /* ---------- setup screen ---------- */

  function countBy(pred) {
    return bank.questions.filter(pred).length;
  }

  function addCheckbox(container, name, value, label, count) {
    const row = UI.el('label', 'check');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = name;
    input.value = value;
    input.checked = true;
    row.appendChild(input);
    row.appendChild(UI.el('span', 'check-label', label));
    row.appendChild(UI.el('span', 'check-count', String(count)));
    container.appendChild(row);
  }

  function buildSetup() {
    TYPES.forEach(function (t) {
      addCheckbox($('type-options'), 'type', t.id, t.label,
        countBy(function (q) { return q.type === t.id; }));
    });
    Object.keys(bank.lectures).forEach(function (id) {
      addCheckbox($('lecture-options'), 'lecture', id,
        'Lecture ' + id.slice(1) + ' · ' + bank.lectures[id],
        countBy(function (q) { return q.lecture === id; }));
    });
    updateCount();
  }

  function checkedValues(name) {
    return Array.prototype.map.call(
      document.querySelectorAll('input[name="' + name + '"]:checked'),
      function (i) { return i.value; }
    );
  }

  function selectedQuestions() {
    const types = checkedValues('type');
    const lectures = checkedValues('lecture');
    return bank.questions.filter(function (q) {
      return types.indexOf(q.type) !== -1 && lectures.indexOf(q.lecture) !== -1;
    });
  }

  function updateCount() {
    const n = selectedQuestions().length;
    $('setup-count').textContent = n + (n === 1 ? ' question selected' : ' questions selected');
    $('btn-start').disabled = n === 0;
  }

  /* ---------- flow ---------- */

  function startQuiz() {
    session = new Quiz.Session(selectedQuestions(), { shuffle: $('opt-shuffle').checked });
    UI.showScreen('quiz');
    UI.renderQuestion(session);
  }

  function goNext() {
    if (!session || !session.isAnswered()) return;
    session.next();
    if (session.isFinished()) {
      UI.renderResult(session);
      UI.showScreen('result');
      $('result-title').focus({ preventScroll: true });
    } else {
      UI.renderQuestion(session);
    }
  }

  function choose(key) {
    if (!session || session.isAnswered()) return;
    const entry = session.answer(key);
    if (entry) UI.showAnswer(session, entry);
  }

  /* ---------- events ---------- */

  $('setup-form').addEventListener('change', updateCount);
  $('setup-form').addEventListener('submit', function (e) {
    e.preventDefault();
    startQuiz();
  });

  $('options').addEventListener('click', function (e) {
    const btn = e.target.closest('.option');
    if (btn && !btn.disabled) choose(btn.dataset.key);
  });

  $('btn-next').addEventListener('click', goNext);

  $('btn-retry').addEventListener('click', function () {
    session.retryMissed();
    UI.showScreen('quiz');
    UI.renderQuestion(session);
  });

  $('btn-restart').addEventListener('click', function () {
    session.restart();
    UI.showScreen('quiz');
    UI.renderQuestion(session);
  });

  $('btn-setup').addEventListener('click', function () {
    UI.showScreen('setup');
  });

  $('btn-quit').addEventListener('click', function () {
    if (window.confirm('Leave this quiz? Your progress in this run will be lost.')) {
      UI.showScreen('setup');
    }
  });

  document.addEventListener('keydown', function (e) {
    if ($('screen-quiz').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = session && session.current();
    if (!q) return;

    if (!session.isAnswered()) {
      const k = e.key.toUpperCase();
      if (q.type === 'tf') {
        if (k === 'T' || k === '1') choose('true');
        else if (k === 'F' || k === '2') choose('false');
      } else {
        const byLetter = 'ABCD'.indexOf(k);
        const byNumber = '1234'.indexOf(k);
        const idx = byLetter !== -1 ? byLetter : byNumber;
        if (idx !== -1) choose('ABCD'.charAt(idx));
      }
    } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && document.activeElement !== $('btn-next'))) {
      e.preventDefault();
      goNext();
    }
  });

  buildSetup();
})();
