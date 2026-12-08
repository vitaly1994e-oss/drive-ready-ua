(()=>{'use strict';const $=s=>document.querySelector(s),D=window.DRU;const originalQuestions=[
['traffic','На світлофорі червоне світло, стоп-лінія перед перехрестям. Як діяти?', ['Зупинитися перед стоп-лінією','Продовжити, якщо немає авто'],0,'Червоний сигнал забороняє рух. Зупинися у встановленому місці.','🚦'],
['traffic','Зелений сигнал дозволяє поворот праворуч, однак пішоходи переходять дорогу.',['Дати дорогу пішоходам','Проїхати швидше, адже зелений'],0,'Потрібно дати дорогу пішоходам.','🚦'],
['priority','Перед перехрестям установлено знак «Дати дорогу».',['Уважно оцінити обстановку й надати перевагу відповідним авто','Проїхати першим, якщо поспішаєш'],0,'Виконуй вимоги знаків пріоритету.','🔻'],
['priority','На рівнозначному нерегульованому перехресті авто наближається справа.',['Дати дорогу авто справа','Виїхати першим незалежно від обстановки'],0,'Для рівнозначних доріг діє правило перешкоди справа, з винятками ПДР.','↗️'],
['pedestrian','Пішохід уже переходить нерегульований перехід.',['Не створювати йому перешкод, за необхідності зупинитися','Продовжити рух без зміни швидкості'],0,'На переході треба надати дорогу пішоходу.','🚶'],
['tram','На регульованому перехресті трамвай та автомобіль мають одночасно дозволений сигнал для руху.',['Врахувати встановлені ПДР правила переваги трамвая','Завжди їхати першим на автомобілі'],0,'За загальним правилом у рівних умовах трамвай має перевагу, крім визначених ПДР винятків.','🚋'],
['circle','На нерегульованому перехресті зі знаком 4.10 автомобіль уже рухається по колу.',['Надати перевагу авто на кільці у випадку, передбаченому ПДР','В’їхати без огляду'],0,'На кільці важливо виконувати вимоги знаків та правила пріоритету.','🔄'],
['priority','Регулювальник подає сигнал, відмінний від сигналу світлофора.',['Виконати сигнал регулювальника','Ігнорувати регулювальника'],0,'Сигнали регулювальника пріоритетні.','👮']
];
const originalScenes = [
 {section:8, clause:'8.10', sign:'Червоний сигнал', action:'Стоп перед лінією', actor:'', position:'stop'},
 {section:16, clause:'16.2', sign:'Зелений сигнал', action:'Пішохід проходить першим', actor:'🚶', position:'east-cross'},
 {section:16, clause:'16.11', sign:'Дати дорогу', action:'Авто на головній дорозі проїжджає першим', actor:'🚙', position:'east'},
 {section:16, clause:'16.12', sign:'Рівнозначні дороги', action:'Авто справа проїжджає першим', actor:'🚙', position:'east'},
 {section:18, clause:'18.1', sign:'Пішохідний перехід', action:'Пішохід проходить першим', actor:'🚶', position:'crossing'},
 {section:16, clause:'16.7', sign:'Дозволено рух обом', action:'Трамвай має перевагу', actor:'🚋', position:'west'},
 {section:16, clause:'16.12', sign:'Знак 4.10', action:'Авто на колі має перевагу', actor:'🚙', position:'circle'},
 {section:8, clause:'8.3', sign:'Регулювальник', action:'Виконуй сигнал регулювальника', actor:'👮', position:'center'},
];

const extraSituations = [
 ["green-queue", "traffic", "Зелений сигнал, але машини за перехрестям стоять. Якщо виїдеш, доведеться зупинитися на перехресті й перегородити рух. Як діяти?", "Дочекатися вільного місця за перехрестям", "Виїхати й чекати посеред перехрестя", "Зелений сигнал не дозволяє блокувати перехрестя через затор.", "16.4", "Зелений · затор", "Чекай перед перехрестям", "🚙", "east"],
 ["crossing-clears", "traffic", "Тобі ввімкнувся зелений, а автомобіль ще завершує рух через перехрестя. Хто має проїхати першим?", "Автомобіль, який вже завершує проїзд", "Я, бо отримав зелений сигнал", "На початку дозволеного сигналу потрібно дати іншим завершити проїзд.", "16.5", "Щойно ввімкнувся зелений", "Дай завершити проїзд", "🚙", "east"],
 ["green-left", "traffic", "Ти повертаєш ліворуч на основний зелений. Зустрічний автомобіль їде прямо. Хто має перевагу?", "Зустрічний автомобіль", "Я, бо почав поворот", "Під час лівого повороту на основний зелений потрібно дати дорогу зустрічному авто, що рухається прямо.", "16.6", "Ліворуч на зелений", "Пропусти зустрічне авто", "🚙", "north"],
 ["exit-red", "traffic", "Ти виїхав на перехрестя на зелений. На виїзді сигнал став червоним, а перед виїзним світлофором немає стоп-лінії чи знака 5.69. Як діяти?", "Виїхати з перехрестя в наміченому напрямку", "Зупинитися посеред перехрестя й чекати нового зеленого", "За цих умов потрібно завершити проїзд у наміченому напрямку.", "16.8", "Червоний на виїзді", "Заверши проїзд", "🚦", "north"],
 ["red-arrow", "traffic", "Додаткова секція дозволяє поворот праворуч, а основний сигнал червоний. Зліва їде автомобіль. Хто має перевагу?", "Автомобіль з іншого напрямку", "Я, бо стрілка вже ввімкнулася", "Стрілка разом із заборонним основним сигналом вимагає уступити транспортним засобам з інших напрямків.", "16.9", "Стрілка в додатковій секції", "Пропусти транспорт з інших напрямків", "🚙", "west"],
 ["priority-lights", "priority", "Перед перехрестям є знак «Головна дорога», але справний світлофор показує червоне. Як діяти?", "Зупинитися на заборонний сигнал", "Їхати, бо знак дає перевагу", "На регульованому перехресті знаки пріоритету не діють.", "16.1", "Світлофор працює", "Керуйся світлофором", "🚦", "east"],
 ["yellow-flash", "priority", "Світлофор миготить жовтим, регулювальника немає, перед тобою знак «Дати дорогу». Як визначити черговість?", "Керуватися знаком і правилами нерегульованого перехрестя", "Вважати, що миготливий жовтий дає перевагу", "За таких умов перехрестя нерегульоване.", "16.1", "Миготливий жовтий", "Звір знаки пріоритету", "🔻", "east"],
 ["yield-line", "priority", "Ти на другорядній дорозі. Треба зупинитися й пропустити авто, а перед перехрестям нанесено розмітку 1.13. Де зупинитися?", "Перед розміткою", "За розміткою, ближче до середини перехрестя", "Якщо треба зупинитися для надання переваги, зупинись перед розміткою.", "16.3", "Є лінія на під’їзді", "Зупинись перед розміткою", "🚙", "stop"],
 ["equal-left", "priority", "На нерегульованому перехресті рівнозначних доріг ти повертаєш ліворуч, а зустрічне авто їде прямо. Хто проїжджає першим?", "Зустрічне авто", "Авто, що повертає ліворуч", "Під час лівого повороту зустрічний транспорт, який їде прямо або праворуч, має перевагу.", "16.13", "Рівнозначні дороги · ліворуч", "Пропусти зустрічне авто", "🚙", "north"],
 ["bend-main", "priority", "Головна дорога змінює напрямок. Ти і автомобіль праворуч під’їжджаєте по головній. Як визначити перевагу між вами?", "Застосувати правила рівнозначних доріг", "Вважати, що перевага у того, хто їде прямо", "Водії на головній визначають черговість між собою за правилами рівнозначних доріг.", "16.14", "Головна змінює напрямок", "Дай дорогу авто справа", "🚙", "east"],
 ["surface-unknown", "priority", "Перед перехрестям немає знаків пріоритету. Через сніг ти не можеш визначити, чи є покриття на дорозі. Як оцінити свою дорогу?", "Вважати, що ти на другорядній", "Вважати її головною, якщо вона ширша", "Коли покриття неможливо визначити і немає знаків пріоритету, вважай свою дорогу другорядною.", "16.15", "Покриття не видно", "Вважай свою дорогу другорядною", "", "east"],
 ["bike-turn", "pedestrian", "Ти повертаєш праворуч. Велосипедист праворуч від тебе рухається прямо в попутному напрямку. Хто має перевагу?", "Велосипедист, який їде прямо", "Я, бо вказав поворот", "Під час повороту потрібно дати дорогу велосипедисту, який рухається прямо в попутному напрямку.", "16.2", "Поворот · велосипедист", "Пропусти велосипедиста", "🚲", "east-cross"],
 ["cross-blocked", "pedestrian", "За пішохідним переходом утворився затор. Вільного місця вистачить лише, щоб зупинитися на розмітці переходу. Як діяти?", "Чекати перед переходом", "Заїхати на перехід, якщо зараз немає пішоходів", "Якщо затор змусить зупинитися на переході, в’їжджати на нього заборонено.", "18.6", "Затор за переходом", "Залиш перехід вільним", "🚙", "crossing"],
 ["next-lane-stops", "pedestrian", "Автомобіль на сусідній смузі зупинився перед нерегульованим переходом. Ти ще не бачиш усієї розмітки. Як діяти?", "Сповільнитися і за потреби зупинитися", "Проїхати з тією ж швидкістю", "Продовжуй рух лише після перевірки, що не створиш пішоходам перешкоди чи небезпеки.", "18.4", "Сусіднє авто зупинилося", "Сповільнися й перевір перехід", "🚙", "crossing"],
 ["island", "pedestrian", "Пішохід не встиг завершити перехід і чекає на острівці безпеки. Що потрібно врахувати, проїжджаючи повз?", "Дотриматися безпечного бокового інтервалу", "Їхати впритул до острівця", "Навіть якщо пішохід зупинився на острівці, водію потрібно залишити безпечний інтервал.", "18.3", "Пішохід на острівці", "Залиш безпечний інтервал", "🚶", "crossing"],
 ["white-cane", "pedestrian", "Людина з порушенням зору подає спрямованою вперед білою тростиною сигнал поза переходом. Як діяти?", "Пропустити людину", "Продовжити рух, бо переходу немає", "Водій має пропустити пішохода, який подає такий сигнал, у будь-якому місці.", "18.5", "Сигнал білою тростиною", "Пропусти пішохода", "🚶", "east"],
 ["tram-equal", "tram", "На нерегульованому перехресті рівнозначних доріг зліва під’їжджає трамвай. Це не кільце. Хто має перевагу?", "Трамвай", "Автомобіль, бо трамвай зліва", "На такому перехресті трамвай має перевагу перед нерейковим транспортом.", "16.12", "Нерегульоване · рівнозначні", "Пропусти трамвай", "🚋", "west"],
 ["tram-left-turn", "tram", "На основний зелений ти повертаєш ліворуч через трамвайні колії. Попутний трамвай продовжує рух. Хто має перевагу?", "Попутний трамвай", "Автомобіль, бо повертає", "Під час лівого повороту на основний зелений нерейковий транспорт має дати дорогу попутному трамваю.", "16.6", "Лівий поворот · попутний трамвай", "Дай дорогу трамваю", "🚋", "west"],
 ["tram-boarding", "tram", "Трамвай стоїть на зупинці з відчиненими дверима. Пасажири йдуть до нього через твою смугу для посадки з проїзної частини. Як діяти?", "Зупинитися й дати дорогу пасажирам", "Об’їхати їх по своїй смузі", "Коли посадка або висадка відбувається з проїзної частини, водій має зупинитися і дати дорогу пішоходам біля трамвая.", "18.8", "Посадка з проїзної частини", "Зупинись і пропусти пасажирів", "🚋", "east"],
 ["circle-exit", "circle", "Ти на внутрішній смузі кільця, праворуч поруч їде інше авто, і його траєкторія перетинається з твоїм виїздом. Як діяти?", "Виїжджати лише коли не створиш йому перешкоди", "Виїхати одразу, бо ти на внутрішній смузі", "Виїзд з будь-якої смуги за відсутності інших вказівок можливий лише без перешкод попутному транспорту праворуч.", "10.5", "Виїзд із кільця", "Не перешкоджай руху праворуч", "🚙", "circle"],
 ["circle-markings", "circle", "Розмітка на кільці дозволяє виїзд з правої смуги, а твоя смуга веде далі по колу. Що робити?", "Рухатися за розміткою своєї смуги", "Виїхати з поточної смуги попри розмітку", "Якщо напрямок руху визначений розміткою або знаками, потрібно виконувати їхні вимоги.", "10.5", "Виїзд · напрямки смуг", "Дотримуйся розмітки", "🚙", "circle"],
];
const bank = [
 ...originalQuestions.map(([topic, question, answers, , explanation, icon], index) => ({
  id: 'original-' + index, topic, question, answers, explanation, icon, scene: originalScenes[index],
 })),
 ...extraSituations.map(([id, topic, question, correct, wrong, explanation, clause, sign, action, actor, position]) => ({
  id, topic, question, answers: [correct, wrong], explanation, icon: '',
  scene: {section: Number(clause.split('.')[0]), clause, sign, action, actor, position},
 })),
];

function drawScene(question) {
 const plan = question.scene;
 const scene = $('#scene-actors');
 scene.dataset.position = plan.position;
 scene.replaceChildren();
 const sign = document.createElement('span');
 sign.className = 'scene-condition';
 sign.textContent = plan.sign;
 scene.append(sign);
 if (plan.actor) {
  const actor = document.createElement('span');
  actor.className = 'scene-actor';
  actor.textContent = plan.actor;
  scene.append(actor);
 }
 $('#scene-result').hidden = true;
 $('#intersection-rule').hidden = true;
}

function revealScene(question) {
 const plan = question.scene;
 const result = $('#scene-result');
 result.textContent = plan.action;
 result.hidden = false;
 const rule = $('#intersection-rule');
 rule.href = 'https://pdr.infotech.gov.ua/theory/rules/' + plan.section;
 rule.textContent = 'Пункт ПДР ' + plan.clause;
 rule.hidden = false;
}
const savedSeen = D.load('intersection-seen-v1', []);
const seen = new Set(Array.isArray(savedSeen) ? savedSeen : []);
const topicSelect = $('#intersection-topic');
const nextButton = $('#intersection-new');
const resetButton = $('#intersection-reset');
let active = null;
let answered = false;
let answerIndex = null;
let reversed = false;
let reviewing = false;
let reviewQueue = [];
const savedMistakes = D.load('intersection-mistakes-v1', []);
const mistakes = new Set(Array.isArray(savedMistakes) ? savedMistakes : []);

function updateReview(){
 const missed = bank.filter(item => mistakes.has(item.id));
 $('#intersection-review').hidden = !missed.length && !reviewing;
 $('#intersection-review-exit').hidden = !reviewing;
 $('#intersection-review-start').hidden = reviewing || !missed.length;
 const topics = new Map();
 for (const item of missed){
  const label = topicSelect.querySelector('option[value="'+item.topic+'"]')?.textContent || item.topic;
  topics.set(label,(topics.get(label)||0)+1);
 }
 const list = $('#intersection-mistakes');
 list.replaceChildren();
 for(const [label,count] of topics){
  const line=document.createElement('li');
  line.textContent=label+' · '+count;
  list.append(line);
 }
}

function saveCurrent(){
 if(reviewing)return;
 D.store('intersection-current-v1',active ? {
  id:active.id,topic:topicSelect.value,answerIndex,reversed,
 } : null);
}

function currentBank() {
 const topic = topicSelect.value;
 return bank.filter(item => !topic || item.topic === topic);
}

function next(resume = null) {
 const pool = currentBank();
 active = reviewing ? reviewQueue.shift() || null :
  (resume && pool.find(item => item.id === resume.id)) || pool.find(item => !seen.has(item.id)) || null;
 answered = false;
 reversed = resume ? resume.reversed === true : Math.random() < 0.5;
 answerIndex = resume && (resume.answerIndex === 0 || resume.answerIndex === 1) ? resume.answerIndex : null;
 const done = pool.filter(item => seen.has(item.id)).length;
 $('#intersection-counter').textContent = 'Переглянуто: ' + done + ' з ' + pool.length;
 $('#intersection-feedback').textContent = '';
 $('#intersection-feedback').className = '';
 $('#intersection-options').replaceChildren();
 $('#intersection-scene').hidden = !active;
 $('#intersection-rule').hidden = true;
 resetButton.hidden = Boolean(active) || reviewing;
 nextButton.disabled = !active;
 if (!active) {
  $('#intersection-question').textContent = reviewing ? 'Повторення завершено' : 'Усі ситуації в цій добірці переглянуто';
  saveCurrent();
  updateReview();
  return;
 }
 if(!reviewing){seen.add(active.id);D.store('intersection-seen-v1',[...seen]);}
 $('#intersection-counter').textContent = reviewing ? 'Робота над помилками · залишилося ' + (reviewQueue.length+1) : 'Переглянуто: ' + pool.filter(item=>seen.has(item.id)).length + ' з ' + pool.length;
 saveCurrent();
 drawScene(active);
 $('#intersection-sign').textContent = active.icon;
 $('#intersection-sign').hidden = !active.icon;
 $('#intersection-question').textContent = active.question;
 const options = active.answers.map((text, index) => ({text, correct: index === 0}));
 if (reversed) options.reverse();
 for (const option of options) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'answer';
  button.textContent = option.text;
  button.onclick = () => choose(option, options);
  $('#intersection-options').append(button);
 }
 if(answerIndex!==null)choose(options[answerIndex],options,true);
 updateReview();
}

function choose(option, options, restored = false) {
 if (answered) return;
 answered = true;
 revealScene(active);
 if(!restored){
  answerIndex=options.indexOf(option);
  if(!option.correct)mistakes.add(active.id);
  else if(reviewing)mistakes.delete(active.id);
  D.store('intersection-mistakes-v1',[...mistakes]);
  updateReview();
  saveCurrent();
  const history = D.load('intersection-history', []);
  const entry = {date: new Date().toISOString(), topic: active.topic, correct: option.correct};
  D.store('intersection-history', [...(Array.isArray(history) ? history : []), entry].slice(-100));
 }
 Array.from($('#intersection-options').children).forEach((button, index) => {
  button.disabled = true;
  button.classList.toggle('correct', options[index].correct);
  button.classList.toggle('wrong', options[index] === option && !option.correct);
 });
 $('#intersection-feedback').className = 'feedback';
 $('#intersection-feedback').textContent = (option.correct ? 'Правильно. ' : 'Помилка. ') + active.explanation;
}

resetButton.onclick = () => {
 for (const item of currentBank()) seen.delete(item.id);
 D.store('intersection-seen-v1', [...seen]);
 next();
};
nextButton.onclick = () => next();
topicSelect.onchange = () => { reviewing=false; next(); };
$('#intersection-review-start').onclick = () => {
 reviewing=true;
 reviewQueue=bank.filter(item=>mistakes.has(item.id));
 next();
};
$('#intersection-review-exit').onclick = () => { reviewing=false; next(D.load('intersection-current-v1',null)); };
const savedCurrent = D.load('intersection-current-v1', null);
if(savedCurrent && Array.from(topicSelect.options).some(option=>option.value===savedCurrent.topic)){
 topicSelect.value=savedCurrent.topic;
}
const requestedTopic = new URLSearchParams(location.search).get('topic');
if (requestedTopic && Array.from(topicSelect.options).some(option => option.value === requestedTopic)) {
 topicSelect.value = requestedTopic;
 next(savedCurrent?.topic === requestedTopic ? savedCurrent : null);
} else {
 next(savedCurrent);
}
})();
