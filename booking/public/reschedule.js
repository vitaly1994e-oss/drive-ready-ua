const find=id=>document.getElementById(id);
const verify=find('verify'), move=find('move');
const date=find('date'), time=find('time'), submit=move.querySelector('button');
const status=find('status'), current=find('current');
const code=location.hash.slice(1).toUpperCase();
let credentials, booking, requestId=0;
const showNote=find('show-note'), lessonNote=find('lesson-note');

async function api(path,body){
 const response=await fetch('/api/'+path,body?{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
 }:{});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'Не вдалося виконати дію. Спробуй ще раз.');
 return result;
}
function describe(lesson){
 const day=new Intl.DateTimeFormat('uk-UA',{dateStyle:'long',timeZone:'UTC'}).format(new Date(lesson.date+'T00:00:00Z'));
 return day+' о '+lesson.time+' · '+lesson.duration+' хв';
}
if(!/^[A-F0-9]{10}$/.test(code)){
 verify.classList.add('hidden');
 status.textContent='Відкрий посилання з екрана підтвердження запису або зв’яжись з інструктором.';
}
verify.onsubmit=async event=>{
 event.preventDefault();
 const button=verify.querySelector('button');
 button.disabled=true;
 status.textContent='Шукаємо запис…';
 try{
  const auth={code,phone:find('phone').value.trim()};
  const result=await api('manage/lookup',auth);
  current.textContent='Поточний запис: '+describe(result.booking);
  credentials=auth;booking=result.booking;
  showNote.classList.remove('hidden');
  if(!result.booking.canChange){
   verify.classList.add('hidden');
   showNote.focus();
   status.textContent='Цей запис неможливо перенести онлайн. Зв’яжись з інструктором.';
   return;
  }
  const info=await api('info');
  const last=new Date(info.today+'T00:00:00Z');
  last.setUTCDate(last.getUTCDate()+info.horizon);
  date.min=info.today;date.max=last.toISOString().slice(0,10);
  verify.classList.add('hidden');move.classList.remove('hidden');
  date.focus();
  status.textContent='';
 }catch(error){status.textContent=error.message}
 finally{button.disabled=false}
};
date.onchange=async()=>{
 const id=++requestId;
 time.replaceChildren(new Option('Обери час',''));time.disabled=true;submit.disabled=true;
 status.textContent='';
 if(!date.value||!date.validity.valid)return;
 status.textContent='Завантажуємо вільний час…';
 try{
  const {slots}=await api('slots?'+new URLSearchParams({date:date.value,durationMinutes:booking.duration}));
  if(id!==requestId)return;
  for(const slot of slots){
   if(slot.status==='free')time.add(new Option(slot.time,slot.time));
  }
  time.disabled=time.options.length===1;
  status.textContent=time.disabled?'На цю дату немає вільного часу. Обери іншу дату.':'';
 }catch(error){if(id===requestId)status.textContent=error.message}
};
time.onchange=()=>{submit.disabled=!time.value};
move.onsubmit=async event=>{
 event.preventDefault();
 if(submit.disabled||!credentials)return;
 submit.disabled=true;date.disabled=true;time.disabled=true;
 status.textContent='Переносимо заняття…';
 try{
  const result=await api('manage/reschedule',{...credentials,date:date.value,time:time.value,durationMinutes:booking.duration});
  current.textContent='Новий запис: '+describe(result);
  status.textContent='Заняття перенесено. Збережи цей час у календарі.';
  move.classList.add('hidden');
 }catch(error){
  status.textContent=error.message;
  time.disabled=false;submit.disabled=false;
 }finally{date.disabled=false}
};

showNote.onclick=async()=>{
 if(!credentials)return;
 if(showNote.getAttribute('aria-expanded')==='true'){
  showNote.setAttribute('aria-expanded','false');
  showNote.textContent='Відкрити нотатку інструктора';
  lessonNote.classList.add('hidden');
  lessonNote.textContent='';
  return;
 }
 showNote.disabled=true;
 try{
  const result=await api('manage/lesson-note',credentials);
  lessonNote.textContent=result.note||'Інструктор ще не додав нотатку.';
  lessonNote.classList.remove('hidden');
  showNote.setAttribute('aria-expanded','true');
  showNote.textContent='Приховати нотатку';
 }catch(error){status.textContent=error.message}
 finally{showNote.disabled=false}
};
