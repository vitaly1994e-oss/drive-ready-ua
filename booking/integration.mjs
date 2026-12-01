import {test} from 'node:test';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:10000';
const phone='+380671234567';
const authpass='test-admin-password-123456';
const dateAdd=(d,n)=>{const dt=new Date(d+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+n);return dt.toISOString().slice(0,10)};
async function req(path,options){const r=await fetch(base+path,options);const body=await r.json();return {status:r.status,body,headers:r.headers}}
const json=(method,body,session)=>({method,headers:{'Content-Type':'application/json',...(session?{Cookie:session}:{})},body:JSON.stringify(body)});
test('Two simultaneous students cannot reserve the same lesson',async()=>{
 const info=await req('/api/info');assert.equal(info.status,200);assert.equal(info.body.timezone,'Europe/Kyiv');assert.equal(info.body.duration,60);
 const date=dateAdd(info.body.today,2),slots=await req('/api/slots?date='+date+'&durationMinutes=180');
 assert.equal(slots.status,200);assert.equal(slots.body.slots[0].time,'06:00');assert.equal(slots.body.slots.at(-1).time,'20:00');
 const selected=slots.body.slots.find(s=>s.status==='free');assert.ok(selected);
 const ends=await req('/api/ends?date='+date+'&start='+selected.time);
 assert.equal(ends.status,200);
 assert.equal(ends.body.start,'06:00');
 assert.ok(ends.body.ends.some(x=>x.time==='07:00'&&x.durationMinutes===60));
 assert.ok(ends.body.ends.some(x=>x.time==='08:00'&&x.durationMinutes===120));
 assert.ok(ends.body.ends.some(x=>x.time==='21:00'&&x.durationMinutes===900));

 const submission={date,time:selected.time,durationMinutes:180,name:'Тестовий учень',phone,note:'Лише автоматичний тест',website:'',policyAccepted:true};
 const responses=await Promise.all([req('/api/book',json('POST',submission)),req('/api/book',json('POST',submission))]);
 assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
 assert.equal(responses.find(r=>r.status===201).body.duration,180);
 const endsAfter=await req('/api/ends?date='+date+'&start=06:00');
 assert.equal(endsAfter.status,200);
 assert.equal(endsAfter.body.ends.length,0,'cannot select finish inside booked 3-hour lesson');
 const endsFromNine=await req('/api/ends?date='+date+'&start=09:00');
 assert.ok(endsFromNine.body.ends.some(x=>x.time==='10:00'));
 const reserved=await req('/api/slots?date='+date+'&durationMinutes=60');
 for(const h of ['06:00','07:00','08:00'])assert.equal(reserved.body.slots.find(x=>x.time===h).status,'busy');
 assert.equal(reserved.body.slots.find(x=>x.time==='09:00').status,'free');
 const shorter=await req('/api/slots?date='+date+'&durationMinutes=30');assert.equal(shorter.body.slots.find(x=>x.time==='08:00').status,'busy');
 const overlapAttempt=await req('/api/book',json('POST',{...submission,time:'08:00',durationMinutes:60}));assert.equal(overlapAttempt.status,409);
 const publicDump=JSON.stringify(reserved.body);assert.ok(!publicDump.includes(phone));assert.ok(!publicDump.includes(submission.name));
 const bad=await req('/api/admin/state');assert.equal(bad.status,401);
 const wrong=await req('/api/admin/login',json('POST',{password:'incorrect password'}));assert.equal(wrong.status,401);
 const login=await req('/api/admin/login',json('POST',{password:authpass}));assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const admin=await req('/api/admin/state',{headers:{Cookie:cookie}});assert.equal(admin.status,200);
 const booking=admin.body.bookings.find(b=>b.day===date&&b.start_min===360&&b.status==='confirmed');assert.ok(booking);assert.equal(booking.student_name,submission.name);assert.equal(booking.phone,phone);assert.equal(booking.duration_min,180);
 const cancel=await req('/api/admin/cancel',json('POST',{id:booking.id},cookie));assert.equal(cancel.status,200);
 const after=await req('/api/slots?date='+date);for(const h of ['06:00','07:00','08:00'])assert.equal(after.body.slots.find(x=>x.time===h).status,'free');
 const off=await req('/api/admin/override',json('PUT',{date,closed:true,start:360,end:1260},cookie));assert.equal(off.status,200);
 const closed=await req('/api/slots?date='+date);assert.equal(closed.body.slots.length,0);
 const back=await req('/api/admin/override',json('DELETE',{date},cookie));assert.equal(back.status,200);
 const open=await req('/api/slots?date='+date);assert.equal(open.body.slots.length,15);
 const duration900=await req('/api/slots?date='+date+'&durationMinutes=900');assert.equal(duration900.body.slots.filter(x=>x.status==='free').length,1);
 const blocked=await req('/api/admin/block',json('PUT',{date,time:selected.time,blocked:true},cookie));assert.equal(blocked.status,200);
 const check=await req('/api/slots?date='+date);assert.equal(check.body.slots.find(x=>x.time===selected.time).status,'blocked');
 const overlappingBlock=await req('/api/slots?date='+date+'&durationMinutes=180');assert.equal(overlappingBlock.body.slots.find(x=>x.time==='06:00').status,'blocked');
 const blockedAttempt=await req('/api/book',json('POST',submission));assert.equal(blockedAttempt.status,409);
 const unblocked=await req('/api/admin/block',json('PUT',{date,time:selected.time,blocked:false},cookie));assert.equal(unblocked.status,200);
 const weekly=await req('/api/admin/weekly',json('PUT',{duration:60,days:[1,2,3,4,5,6,7].map(dow=>({dow,enabled:true,start:360,end:1260}))},cookie));assert.equal(weekly.status,200);
 const exportCsv=await fetch(base+'/api/admin/export',{headers:{Cookie:cookie}});assert.equal(exportCsv.status,200);assert.match(exportCsv.headers.get('content-type'),/text\/csv/);
});

test('Students see their scheduled lessons using phone alone; no codes or names disclosed',async()=>{
 const info=await req('/api/info');const d1=dateAdd(info.body.today,4),d2=dateAdd(info.body.today,5);
 const b={date:d1,time:'06:00',durationMinutes:120,name:'Student Lookup Test',phone,note:'Private notes',website:'',policyAccepted:true};
 const a=await req('/api/book',json('POST',b));assert.equal(a.status,201);assert.match(a.body.manageCode,/^[A-F0-9]{10}$/);
 assert.equal(a.headers.get('cache-control'),'no-store');
 const b2=await req('/api/book',json('POST',{...b,date:d2,time:'09:00'}));assert.equal(b2.status,201);
 const lookup=await req('/api/my-lessons',json('POST',{phone:'067 123 45 67'}));
 assert.equal(lookup.status,200);
 assert.ok(lookup.body.lessons.some(x=>x.date===d1&&x.time==='06:00'&&x.end==='08:00'));
 assert.ok(lookup.body.lessons.some(x=>x.date===d2&&x.time==='09:00'));
 const full=JSON.stringify(lookup.body);
 assert.ok(!full.includes('Student Lookup Test'));
 assert.ok(!full.includes('Private notes'));
 assert.ok(!full.includes(phone));
 assert.ok(!full.includes('code'));
 const invalid=await req('/api/my-lessons',json('POST',{phone:'123'}));assert.equal(invalid.status,400);
 const noBookings=await req('/api/my-lessons',json('POST',{phone:'+380998887766'}));assert.equal(noBookings.status,200);assert.deepEqual(noBookings.body.lessons,[]);
 const unauthorized=await req('/api/admin/state');assert.equal(unauthorized.status,401);
 const noCodeCancel=await req('/api/manage/cancel',json('POST',{phone}));assert.equal(noCodeCancel.status,400);
 const noCodeMove=await req('/api/manage/reschedule',json('POST',{phone,date:d2,time:'13:00',durationMinutes:60}));assert.equal(noCodeMove.status,400);
 const login=await req('/api/admin/login',json('POST',{password:authpass}));assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const admin=await req('/api/admin/state',{headers:{Cookie:cookie}});assert.equal(admin.status,200);
 const records=admin.body.bookings.filter(x=>x.student_name==='Student Lookup Test'&&x.status==='confirmed');
 assert.equal(records.length,2);
 const credentials={phone,code:a.body.manageCode};
 const receipt=await req('/api/manage/lookup',json('POST',credentials));
 assert.equal(receipt.status,200);assert.equal(receipt.body.booking.canChange,true);
 assert.ok(!('instructor_note' in receipt.body.booking));
 const wrongPhone=await req('/api/manage/lesson-note',json('POST',{...credentials,phone:'+380998887766'}));
 assert.equal(wrongPhone.status,404);
 const target=records.find(x=>x.code===credentials.code);
 const note='Наступного разу повторити паркування';
 const writeWithoutAuth=await req('/api/admin/lesson-note',json('POST',{id:target.id,note}));
 assert.equal(writeWithoutAuth.status,401);
 const writeNote=await req('/api/admin/lesson-note',json('POST',{id:target.id,note},cookie));
 assert.equal(writeNote.status,200);
 const lessonNote=await req('/api/manage/lesson-note',json('POST',credentials));
 assert.equal(lessonNote.status,200);assert.deepEqual(lessonNote.body,{note});
 assert.equal(lessonNote.headers.get('cache-control'),'no-store');
 const moved=await req('/api/manage/reschedule',json('POST',{...credentials,date:d2,time:'13:00',durationMinutes:120}));
 assert.equal(moved.status,200);assert.equal(moved.body.time,'13:00');
 const movedLookup=await req('/api/my-lessons',json('POST',{phone}));
 assert.ok(movedLookup.body.lessons.some(x=>x.date===d2&&x.time==='13:00'));
 assert.ok(!JSON.stringify(movedLookup.body).includes(note));

 for(const record of records){
  const cancelled=await req('/api/admin/cancel',json('POST',{id:record.id},cookie));assert.equal(cancelled.status,200);
 }
 const after=await req('/api/my-lessons',json('POST',{phone}));assert.equal(after.status,200);assert.equal(after.body.lessons.length,0);
});

test('Invalid dates and malformed JSON return client errors without caching', async () => {
 const invalidDate = await req('/api/slots?date=2026-99-99');
 assert.equal(invalidDate.status, 400);
 assert.equal(invalidDate.headers.get('cache-control'), 'no-store');
 const malformed = await req('/api/book', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: '{',
 });
 assert.equal(malformed.status, 400);
 assert.equal(malformed.headers.get('cache-control'), 'no-store');
 assert.deepEqual(malformed.body, {error: 'Невірний JSON'});
});

test('Training start accepts a bodyless signal from the public training site', async () => {
 const endpoint = base+'/metrics/practice-start';
 const origin = 'https://drive-ready-ua.onrender.com';
 const rejected = await fetch(endpoint,{method:'POST',headers:{Origin:'https://example.org'}});
 assert.equal(rejected.status,403);
 const accepted = await fetch(endpoint,{method:'POST',headers:{Origin:origin}});
 assert.equal(accepted.status,204);
 assert.equal(accepted.headers.get('access-control-allow-origin'),origin);
 assert.equal(accepted.headers.get('set-cookie'),null);
 assert.equal(await accepted.text(),'');
});

test('Static booking origin can use public endpoints without gaining private API access',async()=>{
 const origin='https://drive-ready-ua.onrender.com';
 const preflight=await fetch(base+'/api/book',{
  method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'Content-Type'},
 });
 assert.equal(preflight.status,204);
 assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
 assert.equal(preflight.headers.get('access-control-allow-credentials'),null);
 const booking=await req('/api/book',{...json('POST',{}),headers:{Origin:origin,'Content-Type':'application/json'}});
 assert.equal(booking.status,400);
 assert.equal(booking.headers.get('access-control-allow-origin'),origin);
 const publicInfo=await req('/api/info',{headers:{Origin:origin}});
 assert.equal(publicInfo.status,200);
 assert.equal(publicInfo.headers.get('access-control-allow-origin'),origin);
 const privateRequest=await req('/api/manage/lookup',{...json('POST',{}),headers:{Origin:origin,'Content-Type':'application/json'}});
 assert.equal(privateRequest.status,403);
 assert.equal(privateRequest.headers.get('access-control-allow-origin'),null);
 const unrelated=await req('/api/book',{...json('POST',{}),headers:{Origin:'https://example.org','Content-Type':'application/json'}});
 assert.equal(unrelated.status,403);
 assert.equal(unrelated.headers.get('access-control-allow-origin'),null);
});
