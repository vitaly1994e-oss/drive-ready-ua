(() => {
  const history = window.DRU.load('intersection-history', []);
  const records = Array.isArray(history) ? history.slice(-100) : [];
  const fallback = document.querySelector('#share-fallback');
  const status = document.querySelector('#share-status');
  let weakest;
  for (const card of document.querySelectorAll('[data-topic]')) {
    const answers = records.filter(entry => entry?.topic === card.dataset.topic && typeof entry.correct === 'boolean');
    const errors = answers.filter(entry => !entry.correct).length;
    const link = card.querySelector('a');
    const title = card.querySelector('h3').textContent;
    card.querySelector('.topic-stats').textContent = answers.length
      ? 'Відповідей: ' + answers.length + ' · правильних: ' + (answers.length - errors) + ' · помилок: ' + errors
      : 'Ще не тренували';
    if (errors && (!weakest || errors > weakest.errors)) weakest = {errors, title, link};
    const share = card.querySelector('.share-task');
    share.hidden = false;
    share.onclick = async () => {
      fallback.hidden = true;
      status.textContent = '';
      try {
        if (navigator.share) await navigator.share({title, url: link.href});
        else {
          await navigator.clipboard.writeText(link.href);
          status.textContent = 'Посилання на тему «' + title + '» скопійовано.';
        }
      } catch (error) {
        if (error.name === 'AbortError') return;
        status.textContent = 'Скопіюйте посилання на завдання.';
        fallback.value = link.href;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
      }
    };
  }
  if (weakest) {
    document.querySelector('#recommendation').hidden = false;
    document.querySelector('#reason').textContent = 'Найбільше помилок у темі «' + weakest.title + '»: ' + weakest.errors + '.';
    const link = document.querySelector('#recommended-link');
    link.href = weakest.link.href;
    link.textContent = 'Повторити · ' + weakest.title;
  }
})();
