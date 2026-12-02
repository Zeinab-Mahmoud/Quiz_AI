/* UI layer: turns Session state into DOM. No quiz logic lives here. */
(function (global) {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function pct(correct, total) {
    return total ? Math.round((correct / total) * 100) : 0;
  }

  function optionText(q, key) {
    const found = Quiz.optionsOf(q).filter(function (o) { return o.key === key; })[0];
    return found ? found.label + '. ' + found.text : '(no answer)';
  }

  function showScreen(name) {
    ['setup', 'quiz', 'result'].forEach(function (s) {
      $('screen-' + s).hidden = s !== name;
    });
    window.scrollTo(0, 0);
  }

  /* ---------- quiz screen ---------- */

  function renderStrip(session) {
    const strip = $('strip');
    strip.textContent = '';
    strip.classList.toggle('dense', session.queue.length > 60);
    session.queue.forEach(function (_, i) {
      const seg = el('span', 'seg');
      const entry = session.log[i];
      if (entry) seg.classList.add(entry.correct ? 'ok' : 'bad');
      else if (i === session.index) seg.classList.add('now');
      strip.appendChild(seg);
    });
  }

  function renderStatus(session) {
    const c = session.counts();
    const retry = session.roundNumber > 1;
    $('round-label').textContent = retry
      ? 'Round ' + session.roundNumber + ' · retrying missed questions'
      : 'Round 1';
    $('progress-text').textContent =
      'Question ' + Math.min(session.index + 1, c.total) + ' of ' + c.total;
    $('score-live').textContent = c.correct + ' correct · ' + c.wrong + ' missed';
  }

  function renderQuestion(session) {
    const q = session.current();
    const bank = global.QUESTION_BANK;

    $('q-lecture').textContent = 'Lecture ' + q.lecture.slice(1) + ' · ' + bank.lectures[q.lecture];
    $('q-type').textContent = q.type === 'tf' ? 'True / False' : 'Multiple choice';
    $('q-text').textContent = q.q;

    const list = $('options');
    list.textContent = '';
    list.classList.toggle('is-tf', q.type === 'tf');
    Quiz.optionsOf(q).forEach(function (o) {
      const btn = el('button', 'option');
      btn.type = 'button';
      btn.dataset.key = o.key;
      btn.appendChild(el('span', 'option-key', o.label));
      btn.appendChild(el('span', 'option-text', o.text));
      btn.appendChild(el('span', 'option-mark'));
      const li = el('li');
      li.appendChild(btn);
      list.appendChild(li);
    });

    const fb = $('feedback');
    fb.hidden = true;
    fb.textContent = '';
    fb.className = 'feedback';

    const next = $('btn-next');
    next.hidden = true;

    renderStrip(session);
    renderStatus(session);
    $('q-text').focus({ preventScroll: true });
  }

  /** Locks the options, colours them, and shows the verdict. */
  function showAnswer(session, entry) {
    const q = entry.question;

    $('options').querySelectorAll('.option').forEach(function (btn) {
      btn.disabled = true;
      const key = btn.dataset.key;
      const mark = btn.querySelector('.option-mark');
      if (key === entry.correctKey) {
        btn.classList.add('is-correct');
        mark.textContent = '✓';
      } else if (key === entry.choice) {
        btn.classList.add('is-wrong');
        mark.textContent = '✕';
      } else {
        btn.classList.add('is-dim');
      }
    });

    const fb = $('feedback');
    fb.textContent = '';
    fb.className = 'feedback ' + (entry.correct ? 'is-ok' : 'is-bad');
    fb.appendChild(el('p', 'verdict', entry.correct ? 'Correct' : 'Not quite'));
    if (!entry.correct) {
      const line = el('p', 'correct-line');
      line.appendChild(document.createTextNode('Correct answer: '));
      line.appendChild(el('strong', null, optionText(q, entry.correctKey)));
      fb.appendChild(line);
    }
    if (q.explanation) fb.appendChild(el('p', 'why', q.explanation));
    fb.hidden = false;

    const next = $('btn-next');
    next.textContent = session.index + 1 >= session.queue.length ? 'See results' : 'Next question';
    next.hidden = false;
    next.focus({ preventScroll: true });

    renderStrip(session);
    renderStatus(session);
  }

  /* ---------- result screen ---------- */

  function renderResult(session) {
    const c = session.counts();
    const missed = session.missed();
    const cleared = missed.length === 0;
    const first = session.firstAttempt();

    $('result-title').textContent = cleared
      ? (session.roundNumber === 1 ? 'Perfect score' : 'All questions cleared')
      : 'Round ' + session.roundNumber + ' finished';

    $('result-score').textContent = c.correct + ' / ' + c.total;
    $('result-percent').textContent = pct(c.correct, c.total) + '%';

    const note = $('result-note');
    if (cleared && session.roundNumber > 1) {
      note.textContent = 'First attempt: ' + first.correct + ' / ' + first.total + ' (' +
        pct(first.correct, first.total) + '%). You closed the gap in ' +
        (session.roundNumber - 1) + (session.roundNumber === 2 ? ' retry round.' : ' retry rounds.');
    } else if (cleared) {
      note.textContent = 'Every question right on the first try.';
    } else if (session.roundNumber > 1) {
      note.textContent = 'First attempt: ' + first.correct + ' / ' + first.total + ' (' +
        pct(first.correct, first.total) + '%). Keep retrying until none are missed.';
    } else {
      note.textContent = missed.length + (missed.length === 1 ? ' question' : ' questions') +
        ' missed. Retry only those, or start over.';
    }

    const rounds = $('result-rounds');
    rounds.textContent = '';
    session.rounds.forEach(function (r) {
      const li = el('li');
      li.appendChild(el('span', 'rounds-name', 'Round ' + r.round));
      li.appendChild(el('span', 'rounds-score', r.correct + ' / ' + r.total + '  (' + pct(r.correct, r.total) + '%)'));
      rounds.appendChild(li);
    });

    const details = $('missed-box');
    const list = $('missed-list');
    list.textContent = '';
    details.hidden = missed.length === 0;
    $('missed-summary').textContent = 'Review missed questions (' + missed.length + ')';
    missed.forEach(function (e) {
      const li = el('li', 'missed-item');
      li.appendChild(el('p', 'missed-q', e.question.q));
      li.appendChild(el('p', 'missed-you', 'Your answer: ' + optionText(e.question, e.choice)));
      const right = el('p', 'missed-right');
      right.appendChild(document.createTextNode('Correct: '));
      right.appendChild(el('strong', null, optionText(e.question, e.correctKey)));
      li.appendChild(right);
      if (e.question.explanation) li.appendChild(el('p', 'missed-why', e.question.explanation));
      list.appendChild(li);
    });

    const retry = $('btn-retry');
    retry.hidden = missed.length === 0;
    retry.textContent = 'Retry ' + missed.length + ' missed ' + (missed.length === 1 ? 'question' : 'questions');
    $('btn-restart').textContent = 'Retake the whole quiz';
  }

  global.UI = {
    $: $, el: el, showScreen: showScreen,
    renderQuestion: renderQuestion, showAnswer: showAnswer, renderResult: renderResult
  };
})(window);
