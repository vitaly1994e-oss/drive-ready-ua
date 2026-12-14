(() => {
  const byId = id => document.getElementById('att-' + id);
  const setup = byId('setup');
  const role = byId('role');
  const category = byId('category');
  const ticket = byId('ticket');
  const topic = byId('topic');
  const instructorTopics = ['truck', 'bus', 'insurance', 'aid'];
  const review = byId('review');
  const options = byId('options');
  const categories = ['A1','A','B1','B','C1','C','D1','D','BE','C1E','CE','D1E','DE','T'];
  const questionPanel = byId('question-panel');
  const result = byId('result');
  const next = byId('next');
  const previous = byId('previous');
  const map = byId('map');
  const finishButton = byId('finish');
  const finishNote = byId('finish-note');
  const countInput = byId('exam-count');
  const minutesInput = byId('exam-minutes');
  const feedback = byId('feedback');
  const storageKey = 'dru-attestation-v1';
  const activeExamKey = 'dru-attestation-active-exam-v1';
  const ticketSize = 6;
  const defaultExamSize = 10;
  const instructorExam = {count: 60, minutes: 60, maxErrors: 6, questionsPerTopic: 6};
  const questions = attestationQuestions.map(([id, track, text, answers, explanation, source, tags, topic]) =>
    ({id, track, text, answers, explanation, source, tags, topic}));
  let stats = {attempts: {}, mistakes: []};
  let session;
  let clock;
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey));
    if (raw && typeof raw.attempts === 'object' && raw.attempts && Array.isArray(raw.mistakes)) stats = raw;
  } catch {
    // Training stays available when browser storage is blocked.
  }

  category.replaceChildren(...categories.map(value => new Option(value, value)));
  category.value = 'B';

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function bank() {
    return [
      ...questions.filter(q => q.track === role.value && (!q.tags || q.tags.includes(category.value))),
      ...questions.filter(q => q.track === 'common'),
    ];
  }

  function selectedScope() {
    return role.value + (role.value === 'instructor' ? ':' + category.value : '');
  }

  function refreshStats() {
    const all = bank();
    const misses = all.filter(q => stats.mistakes.includes(q.id)).length;
    review.disabled = misses === 0;
    review.textContent = 'Робота над помилками (' + misses + ')';
    const record = stats.attempts[selectedScope()];
    const summary = record ? 'Спроб: ' + record.count + ' · Правильних відповідей: ' + record.correct + ' із ' + record.answered
      : 'Для цього напряму ще немає завершених спроб.';
    byId('stats').textContent = summary + ' · Питань для повторення: ' + misses + '.';
  }

  function refreshSetup() {
    const practical = role.value === 'instructor';
    byId('category-label').hidden = !practical;
    category.disabled = !practical;
    byId('full-exam').hidden = !practical;
    byId('topic-settings').hidden = !practical;
    byId('instructor-format').hidden = !practical;
    const all = bank();
    ticket.replaceChildren(...Array.from({length: Math.ceil(all.length / ticketSize)}, (_, i) =>
      new Option('Білет ' + (i + 1) + ' · ' + Math.min(ticketSize, all.length - i * ticketSize) + ' питань', String(i))));
    const previousCount = Number(countInput.value) || defaultExamSize;
    countInput.replaceChildren(...Array.from({length: all.length}, (_, i) => new Option(String(i + 1), String(i + 1))));
    countInput.value = String(Math.min(previousCount, all.length));
    refreshScope();
    refreshStats();
  }

  function refreshScope() {
    const practical = role.value === 'instructor';
    const minutes = minutesInput.validity.valid && minutesInput.value ? minutesInput.value : '—';
    byId('scope').textContent = 'Питань у добірці: ' + bank().length + '. Коротка симуляція: '
      + countInput.value + ' питань · ' + minutes + ' хв.'
      + (practical ? ' Онлайн доступний теоретичний етап. Практичний іспит складають у сервісному центрі.' : '');
  }

  function start(mode) {
    const all = bank();
    let selected;
    const fullExam = mode === 'full-exam';
    if (fullExam) {
      if (role.value !== 'instructor' || all.length < instructorExam.count) return;
      const shuffled = shuffle(all);
      const required = instructorTopics.flatMap(topic =>
        shuffled.filter(question => question.topic === topic).slice(0, instructorExam.questionsPerTopic));
      const remaining = shuffled.filter(question => !instructorTopics.includes(question.topic));
      selected = shuffle([...required, ...remaining.slice(0, instructorExam.count - required.length)]);
      mode = 'exam';
    } else if (mode === 'exam') {
      const specialized = shuffle(all.filter(q => q.track !== 'common'));
      const common = shuffle(all.filter(q => q.track === 'common'));
      const count = Number(countInput.value);
      const commonCount = Math.min(common.length, Math.floor(count / 2));
      const pool = [...specialized.slice(0, count - commonCount), ...common];
      selected = shuffle(pool.slice(0, count));
    } else if (mode === 'topic') {
      selected = shuffle(all.filter(question => question.topic === topic.value));
    } else if (mode === 'review') {
      selected = all.filter(q => stats.mistakes.includes(q.id));
    } else {
      const startIndex = Number(ticket.value) * ticketSize;
      selected = all.slice(startIndex, startIndex + ticketSize);
    }
    if (!selected.length) return;
    session = {
      mode, fullExam, questions: selected, index: 0, answers: new Map(),
      selections: new Map(),
      optionOrder: new Map(selected.map(q => [q.id, shuffle(q.answers)])),
      finishPending: false,
      deadline: mode === 'exam' ? Date.now() + (fullExam ? instructorExam.minutes : Number(minutesInput.value || 12)) * 60_000 : null,
    };
    saveActiveExam();
    showSession();
  }

  function saveActiveExam() {
    if (!session.fullExam) return;
    try {
      sessionStorage.setItem(activeExamKey, JSON.stringify({
        category: category.value,
        ids: session.questions.map(question => question.id),
        order: [...session.optionOrder],
        selections: [...session.selections],
        index: session.index,
        deadline: session.deadline,
      }));
    } catch { /* The attempt remains usable in this tab. */ }
  }

  function clearActiveExam() {
    try { sessionStorage.removeItem(activeExamKey); } catch { /* Storage is optional. */ }
  }

  function restoreActiveExam() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(activeExamKey));
      if (!saved) return;
      if (!categories.includes(saved.category) || !Number.isFinite(saved.deadline)
        || !Array.isArray(saved.ids) || new Set(saved.ids).size !== instructorExam.count
        || saved.ids.length !== instructorExam.count || !Number.isInteger(saved.index)
        || saved.index < 0 || saved.index >= saved.ids.length) return clearActiveExam();

      category.value = saved.category;
      const available = new Map(bank().map(question => [question.id, question]));
      const restored = saved.ids.map(id => available.get(id));
      const optionOrder = new Map(saved.order);
      const selections = new Map(saved.selections);
      const answers = new Map();
      for (const question of restored) {
        const order = question && optionOrder.get(question.id);
        if (!Array.isArray(order) || order.length !== question.answers.length
          || new Set(order).size !== order.length || order.some(answer => !question.answers.includes(answer))) {
          return clearActiveExam();
        }
        if (selections.has(question.id)) {
          const answer = selections.get(question.id);
          if (!order.includes(answer)) return clearActiveExam();
          answers.set(question.id, answer === question.answers[0]);
        }
      }
      session = {
        mode: 'exam', fullExam: true, questions: restored, index: saved.index,
        selections, answers, optionOrder, deadline: saved.deadline,
      };
      refreshSetup();
      showSession();
    } catch { clearActiveExam(); }
  }

  function showSession() {
    setup.hidden = true;
    result.hidden = true;
    if (session.deadline && Date.now() >= session.deadline) {
      finish(true);
      return;
    }
    questionPanel.hidden = false;
    renderQuestion();
    if (session.deadline) {
      tick();
      if (session) clock = setInterval(tick, 250);
    }
  }

  function tick() {
    const left = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
    const time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    byId('timer').textContent = 'Час: ' + time;
    if (!left) finish(true);
  }

  function renderQuestion() {
    const q = session.questions[session.index];
    byId('question').textContent = q.text;
    const exam = session.mode === 'exam';
    byId('position').textContent = 'Питання ' + (session.index + 1) + ' із ' + session.questions.length
      + (exam ? ' · Відповідей: ' + session.answers.size : '');
    clearFinishNotice();
    map.hidden = !exam;
    previous.hidden = !exam;
    previous.disabled = session.index === 0;
    if (exam) renderMap();
    if (!session.deadline) byId('timer').textContent = '';
    feedback.replaceChildren();
    next.hidden = !exam;
    next.textContent = exam ? 'Далі' : session.index === session.questions.length - 1
      ? 'Переглянути результат' : 'Наступне питання';
    next.disabled = exam && session.index === session.questions.length - 1;
    options.replaceChildren();
    for (const answer of session.optionOrder.get(q.id)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button att-option';
      button.textContent = answer;
      if (exam) button.setAttribute('aria-pressed', String(session.selections.get(q.id) === answer));
      button.addEventListener('click', () => choose(q, answer, button));
      options.append(button);
    }
    byId('question').focus();
  }

  function renderMap() {
    const buttons = session.questions.map((q, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button att-map-item';
      button.textContent = String(index + 1);
      const answered = session.answers.has(q.id);
      button.setAttribute('aria-label', 'Питання ' + (index + 1) + (answered ? ', з відповіддю' : ', без відповіді'));
      if (index === session.index) button.setAttribute('aria-current', 'step');
      if (answered) button.classList.add('att-recorded');
      button.addEventListener('click', () => goTo(index));
      return button;
    });
    map.replaceChildren(...buttons);
  }

  function goTo(index) {
    if (!session || index < 0 || index >= session.questions.length) return;
    if (session.deadline && Date.now() >= session.deadline) return finish(true);
    session.index = index;
    saveActiveExam();
    renderQuestion();
  }

  function clearFinishNotice() {
    session.finishPending = false;
    finishNote.hidden = true;
    finishButton.textContent = session.mode === 'exam' ? 'Здати іспит' : 'Завершити спробу';
  }

  function sourceLink(q) {
    const [label, url] = attestationSources[q.source];
    const a = document.createElement('a');
    a.href = url;
    a.textContent = label;
    return a;
  }

  function choose(q, answer, button) {
    if (!session || (session.mode !== 'exam' && session.answers.has(q.id))) return;
    if (session.deadline && Date.now() >= session.deadline) return finish(true);
    const correct = answer === q.answers[0];
    session.answers.set(q.id, correct);
    session.selections.set(q.id, answer);
    saveActiveExam();
    if (session.mode === 'exam') {
      clearFinishNotice();
      for (const option of options.children) option.setAttribute('aria-pressed', String(option === button));
      byId('position').textContent = 'Питання ' + (session.index + 1) + ' із ' + session.questions.length + ' · Відповідей: ' + session.answers.size;
      renderMap();
      feedback.textContent = 'Відповідь записано. Пояснення будуть після завершення.';
      return;
    }
    for (const choice of options.children) {
      choice.disabled = true;
      if (choice.textContent === q.answers[0]) choice.classList.add('att-correct');
    }
    if (!correct) button.classList.add('att-incorrect');
    feedback.append((correct ? 'Правильно. ' : 'Правильна відповідь: ' + q.answers[0] + '. ') + q.explanation + ' ', sourceLink(q));
    next.hidden = false;
    next.focus();
  }

  function finish(timedOut = false) {
    if (!session) return;
    clearInterval(clock);
    if (session.fullExam) clearActiveExam();
    const scope = selectedScope();
    const attempt = stats.attempts[scope] || {count: 0, correct: 0, answered: 0};
    const mistakes = new Set(stats.mistakes);
    let correct = 0;
    const corrections = document.createDocumentFragment();
    for (const q of session.questions) {
      const answered = session.answers.has(q.id);
      if (session.answers.get(q.id)) {
        correct++;
        mistakes.delete(q.id);
        continue;
      }
      if (answered || session.fullExam) mistakes.add(q.id);
      const li = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = q.text + ' ';
      li.append(title, (answered ? 'Ваша відповідь: ' + session.selections.get(q.id) + '. Правильно: ' : 'Без відповіді. Правильно: ') + q.answers[0]
        + '. ' + q.explanation + ' ', sourceLink(q));
      corrections.append(li);
    }
    const count = session.answers.size;
    if (count || timedOut || session.fullExam) {
      stats.attempts[scope] = {count: attempt.count + 1, correct: attempt.correct + correct, answered: attempt.answered + count};
      stats.mistakes = [...mistakes];
      try { localStorage.setItem(storageKey, JSON.stringify(stats)); } catch { /* Keep this visit's statistics. */ }
    }
    const verdict = session.fullExam
      ? (session.questions.length - correct <= instructorExam.maxErrors
        ? 'Пробний іспит складено. ' : 'Пробний іспит не складено. ')
      : '';
    byId('score').textContent = verdict + (timedOut ? 'Час вичерпано. ' : '') + 'Правильних відповідей: ' + correct
      + ' із ' + session.questions.length + ' · Помилок: ' + (count - correct) + ' · Без відповіді: ' + (session.questions.length - count)
      + (session.fullExam ? ' · Зараховано помилок: ' + (session.questions.length - correct) : '') + '.';
    byId('corrections').replaceChildren(corrections);
    session = null;
    questionPanel.hidden = true;
    result.hidden = false;
    refreshStats();
    byId('repeat').hidden = review.disabled;
    const practicalLink = byId('to-practical');
    practicalLink.hidden = role.value !== 'instructor';
    practicalLink.href = '?practiceCategory=' + encodeURIComponent(category.value) + '#instructor-practical';
    byId('result-title').focus();
  }

  setup.addEventListener('submit', event => {
    event.preventDefault();
    start(event.submitter?.value || 'practice');
  });
  role.addEventListener('change', refreshSetup);
  category.addEventListener('change', refreshSetup);
  countInput.addEventListener('change', refreshScope);
  minutesInput.addEventListener('input', refreshScope);
  previous.addEventListener('click', () => goTo(session.index - 1));
  next.addEventListener('click', () => {
    if (!session) return;
    if (session.deadline && Date.now() >= session.deadline) return finish(true);
    if (session.index + 1 === session.questions.length) finish();
    else goTo(session.index + 1);
  });
  finishButton.addEventListener('click', () => {
    if (!session) return;
    if (session.deadline && Date.now() >= session.deadline) return finish(true);
    const unanswered = session.questions.length - session.answers.size;
    if (session.mode === 'exam' && unanswered && !session.finishPending) {
      session.finishPending = true;
      finishNote.textContent = 'Без відповіді: ' + unanswered + '. Поверніться до питань або підтвердіть здачу.';
      finishNote.hidden = false;
      finishButton.textContent = 'Підтвердити здачу';
      return;
    }
    finish();
  });
  byId('repeat').addEventListener('click', () => start('review'));
  byId('restart').addEventListener('click', () => {
    result.hidden = true;
    setup.hidden = false;
    role.focus();
  });
  refreshSetup();
  restoreActiveExam();
})();
