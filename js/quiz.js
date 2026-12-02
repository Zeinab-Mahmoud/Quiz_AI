/* Quiz engine: pure logic, no DOM access.
   A Session walks through a list of questions, records answers, and can start
   a new round containing only the questions that were missed. */
(function (global) {
  'use strict';

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Answer choices for a question, in a common shape for both question types. */
  function optionsOf(q) {
    if (q.type === 'tf') {
      return [
        { key: 'true', label: 'T', text: 'True' },
        { key: 'false', label: 'F', text: 'False' }
      ];
    }
    return Object.keys(q.options).map(function (k) {
      return { key: k, label: k, text: q.options[k] };
    });
  }

  function correctKeyOf(q) {
    return q.type === 'tf' ? String(q.answer) : q.answer;
  }

  function Session(questions, opts) {
    this.base = questions.slice();
    this.shuffleOn = !(opts && opts.shuffle === false);
    this.rounds = []; // finished rounds: { round, total, correct }
    this._startRound(this.base);
  }

  Session.prototype._startRound = function (list) {
    this.queue = this.shuffleOn ? shuffle(list) : list.slice();
    this.index = 0;
    this.log = []; // answered entries of the current round
    this.roundNumber = this.rounds.length + 1;
  };

  Session.prototype.current = function () {
    return this.queue[this.index] || null;
  };

  /** True once the current question has been answered. */
  Session.prototype.isAnswered = function () {
    return this.log.length > this.index;
  };

  Session.prototype.isFinished = function () {
    return this.index >= this.queue.length;
  };

  /** Records the answer for the current question. Ignored if already answered. */
  Session.prototype.answer = function (choiceKey) {
    const q = this.current();
    if (!q || this.isAnswered()) return null;
    const entry = {
      question: q,
      choice: choiceKey,
      correctKey: correctKeyOf(q),
      correct: choiceKey === correctKeyOf(q)
    };
    this.log.push(entry);
    if (this.log.length === this.queue.length) {
      this.rounds.push({
        round: this.roundNumber,
        total: this.queue.length,
        correct: this.log.filter(function (e) { return e.correct; }).length
      });
    }
    return entry;
  };

  Session.prototype.next = function () {
    if (this.isAnswered()) this.index++;
  };

  Session.prototype.counts = function () {
    const correct = this.log.filter(function (e) { return e.correct; }).length;
    return { answered: this.log.length, correct: correct, wrong: this.log.length - correct, total: this.queue.length };
  };

  /** Entries answered wrongly in the current round. */
  Session.prototype.missed = function () {
    return this.log.filter(function (e) { return !e.correct; });
  };

  /** Score of the very first round: the "real" score before any retry. */
  Session.prototype.firstAttempt = function () {
    return this.rounds[0] || null;
  };

  /** Keep only the missed questions and start a new round. */
  Session.prototype.retryMissed = function () {
    const list = this.missed().map(function (e) { return e.question; });
    if (list.length) this._startRound(list);
  };

  /** Forget all progress and start again with the full question list. */
  Session.prototype.restart = function () {
    this.rounds = [];
    this._startRound(this.base);
  };

  global.Quiz = { Session: Session, optionsOf: optionsOf, correctKeyOf: correctKeyOf };
})(window);
