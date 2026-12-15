(() => {
  const form = document.querySelector('#att-drive-form');
  const category = document.querySelector('#att-drive-category');
  const taskList = document.querySelector('#att-drive-tasks');
  const result = document.querySelector('#att-drive-result');
  const theoryCategory = document.querySelector('#att-category');
  const storageKey = 'dru-attestation-practical-v1';

  const preparation = ['prepare', 'Підготовка до руху', 'Перевірте транспортний засіб, робоче місце, оглядовість і засоби безпеки відповідно до категорії.'];
  const movement = ['start', 'Початок руху', 'Оцініть обстановку, подайте сигнал за потреби й почніть рух без створення небезпеки.'];
  const road = ['road', 'Рух за маршрутом', 'Завчасно обирайте смугу та швидкість, дотримуйтеся дистанції і пріоритету. Для трамвая враховуйте рух коліями.'];
  const stop = ['stop', 'Завершення руху', 'Безпечно зупиніться у дозволеному місці та підготуйте транспортний засіб до стоянки.'];
  const vehicleTasks = {
    motorcycle: ['motorcycle', 'Маневр на малій швидкості', 'На навчальному майданчику відпрацюйте плавний поворот і контроль рівноваги.'],
    car: ['car', 'Маневрування в обмеженому просторі', 'На дозволеному майданчику відпрацюйте поворот або паркування з контролем оглядовості.'],
    truck: ['truck', 'Контроль габаритів', 'На навчальному майданчику відпрацюйте поворот з урахуванням габаритів і траєкторії задніх коліс.'],
    trailer: ['trailer', 'Рух із причепом', 'Перевірте зчеплення до виїзду. Відпрацюйте поворот складу лише в безпечних навчальних умовах.'],
    bus: ['bus', 'Під’їзд до зупинки', 'Відпрацюйте плавне наближення і зупинку автобуса, зберігаючи контроль габаритів.'],
    urban: ['urban', 'Рух на визначеному маршруті', 'На навчальному транспорті відпрацюйте безпечний під’їзд до зупинки за процедурою навчального закладу.'],
  };
  const vehicleGroups = {
    A1:'motorcycle', A:'motorcycle', B1:'car', B:'car', C1:'truck', C:'truck',
    D1:'bus', D:'bus', BE:'trailer', C1E:'trailer', CE:'trailer', D1E:'trailer', DE:'trailer', T:'urban',
  };
  let saved = {};
  let categoryChosen = false;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value && typeof value === 'object' && !Array.isArray(value)) saved = value;
  } catch { /* The exercise works without browser storage. */ }

  const available = Object.keys(vehicleGroups);
  category.replaceChildren(...available.map(value => new Option(value, value)));
  const requested = new URLSearchParams(location.search).get('practiceCategory');
  const hasRequestedCategory = available.includes(requested);
  category.value = hasRequestedCategory ? requested : theoryCategory.value;

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Keep the current exercise usable. */ }
  }

  function tasks() {
    return [preparation, movement, vehicleTasks[vehicleGroups[category.value]], road, stop];
  }

  function redraw() {
    result.replaceChildren();
    taskList.replaceChildren();
    for (const [id, title, guidance] of tasks()) {
      const row = document.createElement('div');
      row.className = 'att-drive-row';
      const description = document.createElement('p');
      description.textContent = guidance;
      const label = document.createElement('label');
      label.textContent = title;
      label.htmlFor = 'att-drive-' + id;
      const field = document.createElement('select');
      field.id = label.htmlFor;
      field.name = id;
      field.className = 'field';
      field.replaceChildren(
        new Option('Не перевірено', ''),
        new Option('Виконано', 'done'),
        new Option('Потрібно повторити', 'retry'),
      );
      field.value = saved[category.value]?.[id] || '';
      field.addEventListener('change', () => {
        saved[category.value] = {...saved[category.value], [id]: field.value};
        result.replaceChildren();
        save();
      });
      row.append(label, description, field);
      taskList.append(row);
    }
  }

  category.addEventListener('change', () => {
    categoryChosen = true;
    redraw();
  });
  theoryCategory.addEventListener('change', () => {
    if (categoryChosen || hasRequestedCategory) return;
    category.value = theoryCategory.value;
    redraw();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const marks = new FormData(form);
    const entries = tasks();
    const retries = entries.filter(([id]) => marks.get(id) === 'retry');
    const complete = entries.filter(([id]) => marks.get(id) === 'done').length;
    const overview = document.createElement('p');
    overview.textContent = 'Виконано: ' + complete + ' із ' + entries.length + '. Не перевірено: ' + (entries.length - complete - retries.length) + '.';
    const followUp = document.createElement('p');
    followUp.textContent = retries.length
      ? 'Повторіть: ' + retries.map(([, title]) => title).join(', ') + '.'
      : 'За потреби повторіть вправи зі спостерігачем.';
    result.replaceChildren(overview, followUp);
  });

  document.querySelector('#att-drive-reset').addEventListener('click', () => {
    delete saved[category.value];
    save();
    redraw();
    taskList.querySelector('select')?.focus();
  });

  redraw();
})();
