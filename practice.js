(() => {
  'use strict';

  const bank = [
    ['Розпочніть рух від краю проїзної частини. Ззаду наближається автомобіль.',
      ['Перевірити дзеркала, сліпу зону, подати сигнал і дати дорогу', 'Одразу рушити перед автомобілем'], 0,
      'Виїзд перед автомобілем, що наближається, створює ризик зіткнення.', 'gross'],
    ['Зупиніться біля узбіччя в дозволеному місці. Дорога вільна.',
      ['Переконатися в безпеці, подати сигнал і плавно зупинитися', 'Безпечно зупинитися, але не подати сигнал'], 0,
      'Покажчик потрібен навіть на вільній дорозі. У цьому прикладі пропуск сигналу не створив негайної небезпеки.', 'minor'],
    ['На наступному перехресті поверніть праворуч.',
      ['Повернути праворуч із лівої смуги через зайняту праву', 'Завчасно зайняти дозволене положення, дати дорогу тим, хто має перевагу'], 1,
      'Поворот через зайняту смугу створює загрозу зіткнення. Враховуй знаки, розмітку та інших учасників руху.', 'gross'],
    ['Перед вами знак STOP. Головною дорогою наближається транспорт.',
      ['Повністю зупинитися у визначеному правилами місці та дати дорогу', 'Лише уповільнитися та виїхати перед транспортом'], 0,
      'Знак 2.2 вимагає повної зупинки, а виїзд перед іншим транспортом може спричинити зіткнення.', 'gross'],
    ['Змініть смугу руху ліворуч. У сусідній смузі поруч їде авто.',
      ['Подати сигнал і негайно змінити смугу', 'Перевірити дорожню обстановку та дати дорогу'], 1,
      'Увімкнений сигнал не надає переваги. Перестроювання в зайняту смугу створює ризик зіткнення.', 'gross'],
    ['На переході є пішохід.',
      ['Дати дорогу, за потреби зупинитися', 'Проїхати без зміни швидкості перед пішоходом'], 0,
      'Пішоходам треба надати можливість безпечно перейти.', 'gross'],
    ['Виконайте розворот у дозволеному місці. Через поворот попереду погана видимість.',
      ['Перевірити заборони, розмітку, видимість і безпеку', 'Розвернутися негайно в зоні обмеженої видимості'], 0,
      'Команда екзаменатора не скасовує ПДР. На такій ділянці можна не помітити транспорт, що наближається.', 'gross'],
    ['Виберіть місце для зупинки. Поруч знак заборони зупинки, руху позаду немає.',
      ['Зупинитися під знаком', 'Знайти дозволене та безпечне місце'], 1,
      'Заборона діє навіть на порожній дорозі. У цій ситуації зупинка є порушенням без описаної негайної загрози.', 'minor'],
    ['Завершіть поїздку. Поряд наближається велосипедист.',
      ['Зафіксувати автомобіль, перевірити безпеку виходу', 'Відчинити двері в бік велосипедиста'], 0,
      'Двері можуть перегородити шлях велосипедисту. Переконайся, що відчиняти їх безпечно.', 'gross'],
    ['Ви наближаєтесь до кругового перехрестя. По колу вже їде транспорт.',
      ['Врахувати знаки, організацію руху та дати дорогу транспорту, який має перевагу', 'В’їхати без перевірки прямо перед транспортом на колі'], 0,
      'В’їзд перед транспортом, який має перевагу, може спричинити зіткнення.', 'gross'],
    ['Їдете дорогою з поганою видимістю.',
      ['Їхати зі швидкістю, за якої не встигнете зупинитися в межах видимості', 'Вибрати швидкість, що дозволяє зупинитися в межах видимості'], 1,
      'Швидкість має дозволяти зупинитися до перешкоди в межах видимості дороги.', 'gross'],
  ];

  const $ = selector => document.querySelector(selector);
  const voice = window.DRUVoice;
  const assessment = window.DRUPracticeFeedback;
  let index = 0;
  let score = 0;
  let errors = [];
  let answered = false;
  let voiceTimer;
  let voiceActivated = false;

  voice.init(message => { $('#voice-status').textContent = message; });

  function speak() {
    if (index >= bank.length) return;
    voice.speak(bank[index][0], {rate: Number($('#speed').value), enabled: true});
  }

  function activateVoice() {
    voiceActivated = true;
    $('#voice-on').checked = true;
    speak();
  }

  function render() {
    const finished = index === bank.length;
    clearTimeout(voiceTimer);
    voice.stop();
    answered = false;
    $('#bar').max = bank.length;
    $('#bar').value = index;
    $('#counter').textContent = finished ? 'Тренування завершено' : 'Ситуація ' + (index + 1) + ' із ' + bank.length;
    $('#practice-error-count').textContent = assessment.summary(errors);
    $('#next').classList.toggle('hidden', !finished);
    $('#next').textContent = finished ? 'Повторити' : 'Наступна ситуація →';
    $('#speak').classList.toggle('hidden', finished);
    $('#practice-booking').classList.toggle('hidden', !finished);
    $('#feedback').textContent = '';
    $('#feedback').classList.remove('feedback');
    $('#answers').replaceChildren();
    if (finished) {
      $('#command').textContent = 'Результат: ' + score + ' із ' + bank.length;
      DRU.store('practice-last', {date: new Date().toISOString(), score, total: bank.length});
      return;
    }

    const [scenario, options, correct, explanation, severity] = bank[index];
    $('#command').textContent = scenario;
    options.forEach((option, position) => {
      const button = document.createElement('button');
      button.className = 'answer';
      button.type = 'button';
      button.textContent = option;
      button.onclick = () => {
        if (answered) return;
        answered = true;
        const good = position === correct;
        if (good) {
          score++;
        } else {
          errors.push({severity});
          const previous = DRU.load('practice-errors', []);
          DRU.store('practice-errors', [...previous, scenario].slice(-100));
        }
        for (const [choiceIndex, choice] of [...$('#answers').children].entries()) {
          choice.disabled = true;
          if (choiceIndex === correct) choice.classList.add('correct');
          else if (choiceIndex === position) choice.classList.add('wrong');
        }
        $('#feedback').classList.add('feedback');
        $('#feedback').textContent = good ? 'Правильно. ' + explanation : assessment.message(severity, explanation);
        $('#practice-error-count').textContent = assessment.summary(errors);
        $('#next').classList.remove('hidden');
      };
      $('#answers').append(button);
    });
    if ($('#voice-on').checked && voiceActivated) voiceTimer = setTimeout(speak, 100);
  }

  $('#voice-start').onclick = activateVoice;
  $('#speak').onclick = activateVoice;
  $('#voice-on').onchange = () => {
    if (!$('#voice-on').checked) voice.stop();
    else if (voiceActivated) speak();
  };
  $('#next').onclick = () => {
    if (index === bank.length) {
      index = 0;
      score = 0;
      errors = [];
    } else {
      index++;
    }
    render();
  };
  render();
})();
