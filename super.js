/* UDT Trainer 7.9.1 — Centrum PRO: maksymalna warstwa nauki.
   Zasada: nie zmienia treści pytań, kluczy odpowiedzi ani modelu SRS.
   Nowe dane żyją w state.super (bieżący moduł) i osobnych kluczach kopii. */
(function(){
'use strict';
const SUPER_VERSION='7.9.1';
let pendingConfidence=null, flashPool=[], flashIdx=0, flashRevealed=false;
let pomodoro={left:25*60,total:25*60,timer:null,running:false,phase:'nauka'};
let wakeLock=null;

function sup(){
  if(!state.super||typeof state.super!=='object')state.super={};
  const s=state.super;
  s.confidence=s.confidence||{}; s.confStats=s.confStats||{};
  s.log=Array.isArray(s.log)?s.log:[]; s.flash=s.flash||{known:0,unknown:0,seen:{}};
  s.prefs=s.prefs||{vibrate:true,sound:false,font:100,contrast:false,motion:true};
  s.quests=s.quests||{};
  return s;
}
function esc(x){return typeof escapeHtml==='function'?escapeHtml(String(x??'')):String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function pct(a,b){return b?Math.round(a/b*100):0}
function today(){return typeof todayKey==='function'?todayKey():new Date().toISOString().slice(0,10)}
function saveSup(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function toast(msg){
  let t=document.getElementById('superToast');
  if(!t){t=document.createElement('div');t.id='superToast';t.className='super-toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2600);
}
function beep(ok){
  const p=sup().prefs;
  if(p.vibrate&&navigator.vibrate)navigator.vibrate(ok?35:[60,40,60]);
  if(!p.sound)return;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=beep._c||(beep._c=new C());const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=ok?880:220;g.gain.setValueAtTime(.06,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.18);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.2)}catch(e){}
}
function metrics(){
  const vals=QUESTIONS.map(q=>state.stats[q.id]).filter(Boolean);
  const attempts=vals.reduce((a,x)=>a+(+x.attempts||0),0),correct=vals.reduce((a,x)=>a+(+x.correct||0),0);
  const seen=QUESTIONS.filter(q=>(state.stats[q.id]?.attempts||0)>0).length;
  const status={mastered:0,learning:0,hard:0,unseen:0};
  QUESTIONS.forEach(q=>{const st=typeof questionStatus==='function'?questionStatus(q):'unseen';status[st]=(status[st]||0)+1});
  const sims=(state.history||[]).filter(h=>h.mode==='simulator'||h.mode==='exam');
  const due=typeof srsDueQuestions==='function'?srsDueQuestions().length:0;
  const weak=QUESTIONS.filter(q=>typeof isWeakQuestion==='function'&&isWeakQuestion(q)).length;
  return {attempts,correct,acc:pct(correct,attempts),seen,coverage:pct(seen,QUESTIONS.length),status,sims,
    simAvg:sims.length?Math.round(sims.reduce((a,h)=>a+(+h.pct||0),0)/sims.length):null,
    simPass:sims.filter(h=>h.pass).length,due,weak,
    today:typeof answersToday761==='function'?answersToday761():0,
    goal:Math.max(5,Math.min(200,+state.dailyGoal||25)),
    streak:typeof studyStreak==='function'?studyStreak():0,
    mastery:typeof masteryPercent==='function'?masteryPercent():0};
}
function forecast7(){
  const out=[];const now=new Date();now.setHours(0,0,0,0);
  for(let i=0;i<7;i++){
    const start=now.getTime()+i*86400000,end=start+86400000;
    const n=QUESTIONS.filter(q=>{const st=state.stats[q.id];if(!st||!st.attempts)return false;const due=+st.due||0;return i===0?due<end:(due>=start&&due<end)}).length;
    out.push({label:i===0?'dziś':now.toLocaleDateString('pl-PL',{weekday:'short'}),n,date:new Date(start)});
    now.setDate(now.getDate()+ (i===0?0:0)); // etykiety liczymy z daty startu poniżej
    out[i].label=i===0?'dziś':new Date(start).toLocaleDateString('pl-PL',{weekday:'short'});
  }
  return out;
}
function deptRows(){
  if(typeof departmentStats760!=='function')return [];
  return departmentStats760().filter(d=>d.total>0).sort((a,b)=>(a.pct??101)-(b.pct??101)||b.wrong-a.wrong);
}
function smartPool(n,filter){
  let list=QUESTIONS.filter(filter||(()=>true));
  list.sort((a,b)=>(typeof smartWeight==='function'?smartWeight(b)-smartWeight(a):Math.random()-.5));
  return shuffle(list.slice(0,Math.max(n*2,n))).slice(0,n);
}
function startPool(pool,label){
  if(!pool.length){toast('Ta pula jest pusta — najpierw przerób kilka pytań.');return}
  document.getElementById('mode').value='learn';examSimulator=false;activeWeaknessSession=false;
  hideSuper();startNew(pool);toast(label+': '+pool.length+' pytań');
}
window.superSession=function(kind){
  const m=metrics();
  if(kind==='micro')startPool(smartPool(5),'Mikro-sesja');
  else if(kind==='sprint')startPool(smartPool(10),'Sprint');
  else if(kind==='repair')startPool(smartPool(15,q=>(state.stats[q.id]?.wrong||0)>0),'Naprawa błędów');
  else if(kind==='new')startPool(shuffle(QUESTIONS.filter(q=>!(state.stats[q.id]?.attempts>0))).slice(0,15),'Nowe pytania');
  else if(kind==='due')startPool(smartPool(20,q=>{const st=state.stats[q.id];return st&&st.attempts&&(!st.due||st.due<=Date.now())}),'Powtórki SRS');
  else if(kind==='fav')startPool(smartPool(20,q=>state.favorites.includes(q.id)||!!state.notes[q.id]),'Ulubione i notatki');
  else if(kind==='images')startPool(smartPool(15,q=>!!q.img),'Pytania z rysunkami');
  else if(kind==='marathon')startPool(smartPool(50),'Maraton');
  else if(kind==='night')startPool(smartPool(12,q=>{const st=state.stats[q.id];return (st&&st.wrong>0)||(st&&st.attempts&&(!st.due||st.due<=Date.now()))}),'Powtórka przed snem');
  else if(kind==='recentWrong'){
    const ids=[...new Set(sup().log.filter(x=>!x.ok).map(x=>x.id))].slice(0,20);
    startPool(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean),'Ostatnie błędy');
  }
  else if(kind==='exam'){hideSuper();startExamSimulator()}
  else if(kind==='weak'){hideSuper();startWeaknessTraining()}
};
window.superPlan=function(minutes){
  const n=minutes<=5?5:minutes<=15?15:minutes<=30?30:50;
  const due=smartPool(Math.ceil(n*.4),q=>{const st=state.stats[q.id];return st&&st.attempts&&(!st.due||st.due<=Date.now())});
  const weak=smartPool(Math.ceil(n*.3),q=>(state.stats[q.id]?.wrong||0)>0);
  const fresh=shuffle(QUESTIONS.filter(q=>!(state.stats[q.id]?.attempts>0))).slice(0,Math.ceil(n*.3));
  const seen=new Set(),pool=[...due,...weak,...fresh,...smartPool(n)].filter(q=>!seen.has(q.id)&&seen.add(q.id)).slice(0,n);
  startPool(shuffle(pool),'Plan na '+minutes+' min');
};
window.superDept=function(idx){
  const d=deptRows()[idx];if(!d)return;
  startPool(smartPool(20,q=>typeof mentorCategory==='function'&&mentorCategory(q.q)===d.name),'Dział: '+d.name);
};
/* --- fiszki --- */
window.superFlashStart=function(){
  flashPool=smartPool(30,q=>{const st=state.stats[q.id];return !st||!st.attempts||st.wrong>0||questionStatus(q)!=='mastered'});
  flashIdx=0;flashRevealed=false;renderFlash();
};
function renderFlash(){
  const box=document.getElementById('superFlash');if(!box)return;
  if(!flashPool.length){box.innerHTML='<p class="small">Kliknij „Start fiszek”, a pokażę pytania do szybkiej powtórki bez ABC.</p>';return}
  if(flashIdx>=flashPool.length){box.innerHTML='<div class="feedback good" style="display:block">Koniec fiszek. Świetna robota — możesz zacząć kolejną talię.</div><button onclick="superFlashStart()">Nowa talia</button>';return}
  const q=flashPool[flashIdx];
  box.innerHTML=`<div class="super-flash-card">
    <div class="small">Fiszka ${flashIdx+1}/${flashPool.length} • pytanie ${q.id} • ${esc(typeof mentorCategory==='function'?mentorCategory(q.q):'')}</div>
    <h3>${esc(clean(q.q))}</h3>${q.img?`<img class="qimg" src="${esc(resolveImg(q.img))}" alt="Rysunek do pytania" onclick="openImage(this.src)">`:''}
    ${flashRevealed?`<div class="feedback good" style="display:block">✅ ${esc(clean(q.correctText||q.a[q.correct]))}</div>
      <div class="row"><button onclick="superFlashGrade(true)">Umiem</button><button class="secondary" onclick="superFlashGrade(false)">Jeszcze nie</button><button class="secondary" onclick="hideSuper();startSingleQuestion(${q.id})">Ćwicz jako ABC</button></div>`
    :`<button onclick="superFlashReveal()">Pokaż odpowiedź</button>`}
  </div>`;
}
window.superFlashReveal=function(){flashRevealed=true;renderFlash()};
window.superFlashGrade=function(known){
  const q=flashPool[flashIdx],f=sup().flash;
  if(known)f.known++;else f.unknown++;
  f.seen[q.id]={known,at:Date.now()};saveSup();
  flashIdx++;flashRevealed=false;renderFlash();
};
/* --- pewność odpowiedzi + dziennik błędów --- */
window.superConfidence=function(v){
  pendingConfidence=v;
  document.querySelectorAll('.super-conf button').forEach(b=>b.classList.toggle('active',b.dataset.conf===v));
};
if(typeof addAnswerEffect==='function'){
  addAnswerEffect(({item,isGood,elapsed})=>{
    const s=sup();
    s.log.unshift({id:item.id,ok:!!isGood,at:Date.now(),sec:elapsed||null,conf:pendingConfidence});
    s.log=s.log.slice(0,120);
    if(pendingConfidence){
      const c=s.confStats[pendingConfidence]||(s.confStats[pendingConfidence]={n:0,ok:0});
      c.n++;if(isGood)c.ok++;
      s.confidence[item.id]={v:pendingConfidence,ok:!!isGood,at:Date.now()};
    }
    pendingConfidence=null;saveSup();beep(!!isGood);
    document.querySelectorAll('.super-conf button').forEach(b=>b.classList.remove('active'));
  });
}
/* --- kopie zapasowe wszystkich modułów --- */
function allPayload(){
  const modules={};
  for(const [id,m] of Object.entries(MACHINE_META)){
    try{modules[id]=JSON.parse(localStorage.getItem(m.key)||'null')}catch(e){modules[id]=null}
  }
  modules[activeMachine]=state;
  return {app:'UDT Trainer',version:SUPER_VERSION,exportedAt:new Date().toISOString(),activeMachine,modules};
}
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/json'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
window.superExportAll=function(){download('udt-trainer-wszystkie-moduly-'+today()+'.json',JSON.stringify(allPayload(),null,2));toast('Wyeksportowano wszystkie moduły')};
window.superImportAll=function(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
    try{
      const x=JSON.parse(r.result);
      if(!x.modules||typeof x.modules!=='object')throw new Error('brak modules');
      const ids=Object.keys(x.modules).filter(id=>MACHINE_META[id]&&x.modules[id]&&typeof x.modules[id]==='object');
      if(!ids.length)throw new Error('brak modułów');
      if(!confirm('Import nadpisze postęp modułów: '+ids.join(', ')+'. Najpierw zrobię automatyczną kopię bezpieczeństwa. Kontynuować?'))return;
      superSnapshot(true);
      ids.forEach(id=>localStorage.setItem(MACHINE_META[id].key,JSON.stringify(x.modules[id])));
      setMachine(activeMachine);saveState();renderSuper();toast('Zaimportowano: '+ids.join(', '));
    }catch(e){alert('Nieprawidłowy plik kopii wszystkich modułów.')}
  };
  r.readAsText(f);ev.target.value='';
};
window.superSnapshot=function(silent){
  try{
    const key='udt_super_snapshots_v1';
    const list=JSON.parse(localStorage.getItem(key)||'[]');
    list.unshift({at:new Date().toISOString(),payload:allPayload()});
    localStorage.setItem(key,JSON.stringify(list.slice(0,3)));
    if(!silent)toast('Zapisano migawkę bezpieczeństwa (ostatnie 3)');
    renderSuper();
  }catch(e){if(!silent)alert('Nie udało się zapisać migawki — pamięć przeglądarki może być pełna. Wyeksportuj kopię do pliku.')}
};
window.superRestoreSnapshot=function(i){
  try{
    const list=JSON.parse(localStorage.getItem('udt_super_snapshots_v1')||'[]');
    const snap=list[i];if(!snap)return;
    if(!confirm('Przywrócić migawkę z '+new Date(snap.at).toLocaleString('pl-PL')+'? Bieżący postęp zostanie nadpisany.'))return;
    for(const [id,data] of Object.entries(snap.payload.modules||{})){
      if(MACHINE_META[id]&&data)localStorage.setItem(MACHINE_META[id].key,JSON.stringify(data));
    }
    setMachine(activeMachine);saveState();renderSuper();toast('Migawka przywrócona');
  }catch(e){alert('Nie udało się przywrócić migawki.')}
};
window.superExportCSV=function(){
  const rows=[['pytanie','dzial','status','proby','poprawne','bledy','skutecznosc_%','poziom_SRS','nastepna_powtorka','ulubione','notatka']];
  QUESTIONS.forEach(q=>{const st=state.stats[q.id]||{};
    rows.push([q.id,typeof mentorCategory==='function'?mentorCategory(q.q):'',questionStatus(q),st.attempts||0,st.correct||0,st.wrong||0,
      st.attempts?pct(st.correct,st.attempts):'',st.srsLevel||0,st.due?new Date(st.due).toISOString().slice(0,10):'',
      state.favorites.includes(q.id)?'tak':'',String(state.notes[q.id]||'').replace(/\s+/g,' ')])});
  download('udt-'+activeMachine+'-statystyki.csv','\ufeff'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\n'),'text/csv;charset=utf-8');
};
window.superExportNotes=function(){
  const lines=['# Notatki UDT — '+MACHINE_META[activeMachine].name,''];
  QUESTIONS.filter(q=>state.notes[q.id]).forEach(q=>{
    lines.push('## Pytanie '+q.id,'',clean(q.q),'','Poprawna: '+clean(q.correctText||q.a[q.correct]),'','Notatka: '+state.notes[q.id],'');
  });
  if(lines.length<=2)lines.push('Brak notatek w tym module.');
  download('udt-'+activeMachine+'-notatki.md',lines.join('\n'),'text/markdown;charset=utf-8');
};
window.superPrintWeak=function(){
  const weak=QUESTIONS.filter(q=>(state.stats[q.id]?.wrong||0)>0)
    .sort((a,b)=>{const x=state.stats[a.id],y=state.stats[b.id];return (x.correct/x.attempts)-(y.correct/y.attempts)||y.wrong-x.wrong}).slice(0,30);
  const w=window.open('','_blank');if(!w){alert('Przeglądarka zablokowała nowe okno.');return}
  w.document.write('<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Ściąga słabości UDT</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}h1{font-size:22px}.q{border:1px solid #ccc;border-radius:10px;padding:12px;margin:10px 0;break-inside:avoid}.ok{color:#067a2e;font-weight:700}.note{background:#fff7d6;padding:8px;border-radius:8px}</style></head><body>');
  w.document.write('<h1>🎯 Ściąga słabości — '+esc(MACHINE_META[activeMachine].name)+'</h1><p>'+new Date().toLocaleString('pl-PL')+' • '+weak.length+' pytań</p>');
  weak.forEach(q=>{const st=state.stats[q.id];
    w.document.write('<div class="q"><b>Pytanie '+q.id+'</b> • skuteczność '+pct(st.correct,st.attempts)+'%<p>'+esc(clean(q.q))+'</p><p class="ok">✅ '+esc(clean(q.correctText||q.a[q.correct]))+'</p>'+(state.notes[q.id]?'<p class="note">📝 '+esc(state.notes[q.id])+'</p>':'')+'</div>')});
  w.document.write('</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300);
};
/* --- Pomodoro, wake lock, TTS, preferencje --- */
function pomodoroRender(){
  const el=document.getElementById('superPomodoro');if(!el)return;
  const m=String(Math.floor(pomodoro.left/60)).padStart(2,'0'),s=String(pomodoro.left%60).padStart(2,'0');
  el.innerHTML=`<b>${pomodoro.phase==='nauka'?'🍅 Nauka':'☕ Przerwa'} ${m}:${s}</b>
    <div class="progress"><div class="bar" style="width:${100-pomodoro.left/pomodoro.total*100}%"></div></div>
    <div class="row"><button onclick="superPomodoroToggle()">${pomodoro.running?'⏸ Pauza':'▶ Start'}</button>
    <button class="secondary" onclick="superPomodoroReset(25)">25 min</button>
    <button class="secondary" onclick="superPomodoroReset(15)">15 min</button>
    <button class="secondary" onclick="superPomodoroReset(5)">Przerwa 5</button></div>`;
}
window.superPomodoroReset=function(min){
  clearInterval(pomodoro.timer);pomodoro={left:min*60,total:min*60,timer:null,running:false,phase:min<=5?'przerwa':'nauka'};pomodoroRender();
};
window.superPomodoroToggle=function(){
  if(pomodoro.running){clearInterval(pomodoro.timer);pomodoro.running=false;pomodoroRender();return}
  pomodoro.running=true;
  pomodoro.timer=setInterval(()=>{
    pomodoro.left--;
    if(pomodoro.left<=0){
      clearInterval(pomodoro.timer);pomodoro.running=false;beep(true);
      toast(pomodoro.phase==='nauka'?'Koniec bloku nauki — 5 minut przerwy.':'Przerwa skończona — wracamy do nauki.');
      if('Notification'in window&&Notification.permission==='granted')new Notification('UDT Trainer',{body:pomodoro.phase==='nauka'?'Czas na przerwę':'Wracamy do nauki'});
      pomodoro.left=pomodoro.total;
    }
    pomodoroRender();
  },1000);
  pomodoroRender();
};
window.superWakeLock=async function(){
  try{
    if(wakeLock){await wakeLock.release();wakeLock=null;toast('Ekran może znów gasnąć');return}
    if(!('wakeLock'in navigator)){toast('Ta przeglądarka nie obsługuje blokady wygaszania');return}
    wakeLock=await navigator.wakeLock.request('screen');toast('Ekran pozostanie włączony podczas nauki');
    wakeLock.addEventListener('release',()=>{wakeLock=null});
  }catch(e){toast('Nie udało się włączyć blokady wygaszania')}
};
window.superSpeakQuestion=function(){
  const q=pool&&pool[current];if(!q)return;
  if(!('speechSynthesis'in window)){toast('Brak syntezatora mowy w tej przeglądarce');return}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance('Pytanie '+q.id+'. '+clean(q.q)+'. '+q.a.map((a,i)=>String.fromCharCode(65+i)+'. '+clean(a)).join('. '));
  u.lang='pl-PL';u.rate=.95;speechSynthesis.speak(u);
};
window.superPref=function(key,val){
  const p=sup().prefs;p[key]=val;saveSup();applyPrefs();renderSuper();
};
function applyPrefs(){
  const p=sup().prefs;
  document.documentElement.style.fontSize=(p.font||100)+'%';
  document.documentElement.classList.toggle('super-contrast',!!p.contrast);
  document.documentElement.classList.toggle('super-reduced-motion',p.motion===false);
}
window.superNotify=async function(){
  if(!('Notification'in window)){toast('Brak powiadomień w tej przeglądarce');return}
  const r=await Notification.requestPermission();
  toast(r==='granted'?'Powiadomienia włączone (Pomodoro)':'Powiadomienia nie zostały włączone');
};
/* --- wyszukiwarka PRO --- */
window.superSearch=function(){
  const term=clean(document.getElementById('superSearchInput')?.value||'').toLowerCase();
  const dept=document.getElementById('superSearchDept')?.value||'';
  const sort=document.getElementById('superSearchSort')?.value||'id';
  let list=QUESTIONS.filter(q=>{
    const hay=(q.id+' '+q.q+' '+q.a.join(' ')+' '+(state.notes[q.id]||'')).toLowerCase();
    return(!term||hay.includes(term))&&(!dept||(typeof mentorCategory==='function'&&mentorCategory(q.q)===dept));
  });
  if(sort==='hard')list.sort((a,b)=>{const x=state.stats[a.id],y=state.stats[b.id];const rx=x?.attempts?x.correct/x.attempts:2,ry=y?.attempts?y.correct/y.attempts:2;return rx-ry});
  else if(sort==='wrong')list.sort((a,b)=>(state.stats[b.id]?.wrong||0)-(state.stats[a.id]?.wrong||0));
  else list.sort((a,b)=>a.id-b.id);
  const box=document.getElementById('superSearchResults');
  box.innerHTML='<p class="small">Znaleziono '+list.length+' — pokazuję pierwsze 50. Szukam też w odpowiedziach i notatkach.</p>'+
    list.slice(0,50).map(q=>{const st=state.stats[q.id];
      return `<div class="q-row" onclick="hideSuper();openQuestionDetail(${q.id})"><span class="q-dot ${questionStatus(q)}"></span><div class="q-preview"><b>Pytanie ${q.id}</b><span>${esc(clean(q.q))}</span></div><b>${st?.attempts?pct(st.correct,st.attempts)+'%':'—'}</b></div>`}).join('');
};
/* --- panel --- */
function bar(label,value,max,suffix){
  const p=max?Math.min(100,Math.round(value/max*100)):0;
  return `<div class="super-bar-row"><span>${label}</span><div class="progress"><div class="bar" style="width:${p}%"></div></div><b>${value}${suffix||''}</b></div>`;
}
function questsHTML(m){
  const simToday=(state.history||[]).some(h=>(h.mode==='simulator'||h.mode==='exam')&&String(h.date).slice(0,10)===today());
  const q=[
    ['Odpowiedz na cel dnia',Math.min(m.today,m.goal),m.goal],
    ['Zrób symulator egzaminu',simToday?1:0,1],
    ['Napraw słabości (sesja błędów)',Math.min(sup().log.filter(x=>String(new Date(x.at).toISOString()).slice(0,10)===today()).length,10),10]
  ];
  return q.map(([label,v,max])=>bar((v>=max?'✅ ':'🎯 ')+label,v,max,'/'+max)).join('');
}
function confHTML(){
  const labels={sure:'😎 Pewny',unsure:'🤔 Waham się',guess:'🎲 Strzał'};
  const rows=Object.entries(labels).map(([k,label])=>{
    const c=sup().confStats[k]||{n:0,ok:0};
    return bar(label+' ('+c.n+')',c.n?pct(c.ok,c.n):0,100,'%');
  }).join('');
  return rows+'<p class="small">Przed odpowiedzią zaznacz pewność w sesji. Jeśli „Pewny” ma niską skuteczność, to znak, że trzeba zwolnić i czytać pułapki.</p>';
}
function renderSuper(){
  const panel=document.getElementById('superPanel');if(!panel)return;
  const m=metrics(),depts=deptRows(),fc=forecast7();
  const snaps=(()=>{try{return JSON.parse(localStorage.getItem('udt_super_snapshots_v1')||'[]')}catch(e){return[]}})();
  const recentWrong=[...new Map(sup().log.filter(x=>!x.ok).map(x=>[x.id,x])).values()].slice(0,8);
  const p=sup().prefs;
  panel.innerHTML=`
  <div class="toolbar"><div><h1>🚀 Centrum PRO</h1><div class="small">${esc(MACHINE_META[activeMachine].name)} • wszystko do skutecznej nauki w jednym miejscu • wersja ${SUPER_VERSION}</div></div>
  <button class="secondary" onclick="backToMenu()">Zamknij</button></div>

  <section class="super-hero">
    <div><span>Pokrycie bazy</span><b>${m.coverage}%</b><small>${m.seen}/${QUESTIONS.length} pytań</small></div>
    <div><span>Skuteczność</span><b>${m.acc}%</b><small>${m.correct}/${m.attempts} odpowiedzi</small></div>
    <div><span>Opanowanie</span><b>${m.mastery}%</b><small>🟢 ${m.status.mastered} • 🟡 ${m.status.learning} • 🔴 ${m.status.hard}</small></div>
    <div><span>Symulatory</span><b>${m.simAvg===null?'—':m.simAvg+'%'}</b><small>${m.sims.length} prób • zaliczone ${m.simPass}</small></div>
    <div><span>Na dziś</span><b>${m.today}/${m.goal}</b><small>🔥 seria ${m.streak} dni • SRS zaległe ${m.due}</small></div>
  </section>
  ${bar('Cel dnia',Math.min(m.today,m.goal),m.goal,'/'+m.goal)}

  <h2>⚡ Szybkie sesje</h2>
  <div class="super-grid">
    <button onclick="superSession('micro')">⚡ Mikro 5<small>kiedy masz 2 minuty</small></button>
    <button onclick="superSession('sprint')">🏃 Sprint 10<small>inteligentna mieszanka</small></button>
    <button onclick="superSession('due')">🧠 Powtórki SRS<small>${m.due} zaległych</small></button>
    <button onclick="superSession('repair')">🩹 Naprawa błędów<small>pytania mylone wcześniej</small></button>
    <button onclick="superSession('new')">🌱 Nowe 15<small>nieprzerobione pytania</small></button>
    <button onclick="superSession('weak')">🎯 Moje słabości<small>${m.weak} aktywnych</small></button>
    <button onclick="superSession('images')">🖼️ Z rysunkami<small>diagramy i schematy</small></button>
    <button onclick="superSession('fav')">⭐ Ulubione + notatki<small>Twoje oznaczenia</small></button>
    <button onclick="superSession('night')">🌙 Przed snem 12<small>powtórki i błędy</small></button>
    <button onclick="superSession('marathon')">🏋️ Maraton 50<small>głęboka sesja</small></button>
    <button onclick="superSession('recentWrong')">↩️ Ostatnie błędy<small>z dziennika PRO</small></button>
    <button onclick="superSession('exam')">🎓 Symulator UDT<small>15 pytań • 30 min • od 11/15</small></button>
  </div>
  <h3>⏱️ Ile masz czasu?</h3>
  <div class="row"><button class="secondary" onclick="superPlan(5)">5 min</button><button class="secondary" onclick="superPlan(15)">15 min</button><button class="secondary" onclick="superPlan(30)">30 min</button><button class="secondary" onclick="superPlan(60)">60 min</button></div>

  <h2>🎯 Misje na dziś</h2>${questsHTML(m)}

  <h2>📅 Prognoza powtórek SRS — 7 dni</h2>
  <div class="super-forecast">${fc.map(d=>`<div><span>${d.label}</span><b>${d.n}</b><div class="super-forecast-bar" style="height:${Math.max(6,Math.min(64,d.n*2))}px"></div></div>`).join('')}</div>

  <h2>🗺️ Mapa działów</h2>
  <p class="small">Od najsłabszego. Stuknij dział, żeby zrobić sesję 20 pytań tylko z niego.</p>
  ${depts.map((d,i)=>`<button class="super-dept" onclick="superDept(${i})"><span>${d.icon} <b>${esc(d.name)}</b><small>${d.seen}/${d.total} przerobionych • ${d.wrong} błędów</small></span><span class="super-dept-pct">${d.pct===null?'—':d.pct+'%'}</span></button>`).join('')}

  <h2>🃏 Fiszki bez ABC</h2>
  <p class="small">Najpierw odpowiedz w głowie albo na głos, potem odsłoń. Wynik fiszek nie psuje statystyk ABC.</p>
  <div id="superFlash"></div><button class="secondary" onclick="superFlashStart()">Start fiszek</button>

  <h2>🔎 Wyszukiwarka PRO</h2>
  <div class="grid">
    <div class="field"><label>Szukaj w pytaniach, odpowiedziach i notatkach</label><input id="superSearchInput" placeholder="np. ogranicznik, 120, hakowy" oninput="superSearch()"></div>
    <div class="field"><label>Dział</label><select id="superSearchDept" onchange="superSearch()"><option value="">Wszystkie działy</option>${depts.map(d=>`<option>${esc(d.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Sortowanie</label><select id="superSearchSort" onchange="superSearch()"><option value="id">Numer pytania</option><option value="hard">Najniższa skuteczność</option><option value="wrong">Najwięcej błędów</option></select></div>
  </div><div id="superSearchResults" class="q-list"></div>

  <h2>🧭 Kalibracja pewności</h2>${confHTML()}

  <h2>📓 Dziennik ostatnich błędów</h2>
  ${recentWrong.length?recentWrong.map(x=>{const q=QUESTIONS.find(z=>z.id===x.id);return q?`<div class="q-row" onclick="hideSuper();openQuestionDetail(${q.id})"><span class="q-dot hard"></span><div class="q-preview"><b>Pytanie ${q.id}</b><span>${esc(clean(q.q))}</span></div><b>${new Date(x.at).toLocaleDateString('pl-PL')}</b></div>`:''}).join(''):'<p class="small">Brak błędów w dzienniku PRO. Dziennik zaczyna się od tej wersji.</p>'}

  <h2>🍅 Pomodoro i fokus</h2><div id="superPomodoro"></div>
  <div class="row" style="margin-top:10px"><button class="secondary" onclick="superWakeLock()">🔆 Nie gaś ekranu</button>
  <button class="secondary" onclick="superNotify()">🔔 Powiadomienia Pomodoro</button></div>

  <h2>♿ Wygoda i dostępność</h2>
  <div class="super-grid">
    <button class="secondary" onclick="superPref('font',Math.max(90,(sup().prefs.font||100)-10))">A− Mniejsza czcionka</button>
    <button class="secondary" onclick="superPref('font',Math.min(130,(sup().prefs.font||100)+10))">A+ Większa czcionka (${p.font||100}%)</button>
    <button class="secondary" onclick="superPref('contrast',!sup().prefs.contrast)">${p.contrast?'✅':'⬜'} Wyższy kontrast</button>
    <button class="secondary" onclick="superPref('motion',sup().prefs.motion===false)">${p.motion===false?'✅':'⬜'} Mniej animacji</button>
    <button class="secondary" onclick="superPref('vibrate',!sup().prefs.vibrate)">${p.vibrate?'✅':'⬜'} Wibracja po odpowiedzi</button>
    <button class="secondary" onclick="superPref('sound',!sup().prefs.sound)">${p.sound?'✅':'⬜'} Dźwięk po odpowiedzi</button>
  </div>
  <p class="small">Skróty klawiaturowe w sesji: <b>1–4</b> albo <b>A–D</b> wybierają odpowiedź, <b>Enter</b> = następne, <b>F</b> = ulubione, <b>R</b> = przeczytaj pytanie na głos.</p>

  <h2>💾 Kopie, eksporty i druk</h2>
  <div class="super-grid">
    <button onclick="superExportAll()">📦 Kopia WSZYSTKICH modułów<small>jeden plik JSON</small></button>
    <button class="secondary" onclick="document.getElementById('superImportFile').click()">📥 Import wszystkich modułów<small>z automatyczną migawką przed</small></button>
    <button class="secondary" onclick="superSnapshot()">📸 Migawka bezpieczeństwa<small>ostatnie 3 w przeglądarce</small></button>
    <button class="secondary" onclick="superExportCSV()">📊 Statystyki CSV<small>do Excela / Arkuszy</small></button>
    <button class="secondary" onclick="superExportNotes()">📝 Notatki Markdown<small>z poprawnymi odpowiedziami</small></button>
    <button class="secondary" onclick="superPrintWeak()">🖨️ Ściąga słabości<small>30 pytań do druku / PDF</small></button>
  </div>
  <input id="superImportFile" class="hidden" type="file" accept="application/json" onchange="superImportAll(event)">
  ${snaps.length?'<h3>Migawki</h3>'+snaps.map((s,i)=>`<div class="history-item"><span>${new Date(s.at).toLocaleString('pl-PL')}</span><button class="secondary mini-btn" onclick="superRestoreSnapshot(${i})">Przywróć</button></div>`).join(''):''}

  <h2>✅ Lista gotowości egzaminacyjnej</h2>
  <ul class="super-check">
    <li>${m.coverage>=90?'✅':'⬜'} Pokrycie bazy co najmniej 90% (masz ${m.coverage}%)</li>
    <li>${m.sims.length>=3?'✅':'⬜'} Co najmniej 3 symulatory (masz ${m.sims.length})</li>
    <li>${m.simAvg!==null&&m.simAvg>=80?'✅':'⬜'} Średnia symulatorów co najmniej 80% (masz ${m.simAvg===null?'—':m.simAvg+'%'})</li>
    <li>${m.due===0?'✅':'⬜'} Brak zaległych powtórek SRS (masz ${m.due})</li>
    <li>${m.status.hard===0?'✅':'⬜'} Brak trudnych pytań (masz ${m.status.hard})</li>
    <li>${m.streak>=3?'✅':'⬜'} Seria nauki co najmniej 3 dni (masz ${m.streak})</li>
  </ul>
  <p class="small">Status: ${navigator.onLine?'🟢 online':'🔴 offline — nauka działa dalej'} • dane zapisują się lokalnie na telefonie.</p>`;
  pomodoroRender();renderFlash();
}
function hideSuper(){document.getElementById('superPanel')?.classList.add('hidden')}
window.showSuper=function(){
  ensureSuperUI();hideMainPanels();hideSuper();
  const panel=document.getElementById('superPanel');panel.classList.remove('hidden');
  renderSuper();window.scrollTo({top:0,behavior:'auto'});
};
function ensureSuperUI(){
  sup();applyPrefs();
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('superPanel')){
    const el=document.createElement('div');el.id='superPanel';el.className='card hidden super-panel';
    app.insertBefore(el,footer);
  }
  const dash=document.getElementById('dashboard');
  if(dash&&!document.getElementById('superHomeBtn')){
    const btn=document.createElement('button');
    btn.id='superHomeBtn';btn.className='super-home-btn';btn.onclick=()=>showSuper();
    btn.innerHTML='🚀 Centrum PRO<small>szybkie sesje • fiszki • mapa działów • kopie • Pomodoro</small>';
    const cont=document.getElementById('homeContinueBtn');
    if(cont&&cont.parentNode===dash)dash.insertBefore(btn,cont.nextSibling);else dash.prepend(btn);
  }
  const actions=document.querySelector('.dashboard-actions');
  if(actions&&!document.getElementById('superDashBtn')){
    actions.insertAdjacentHTML('afterbegin','<button id="superDashBtn" onclick="showSuper()">🚀 Centrum PRO</button>');
  }
  // narzędzia w sesji: pewność + czytanie na głos
  const quizCard=document.querySelector('#quiz .card:nth-child(2)')||document.querySelector('#quiz .card');
  if(quizCard&&!document.getElementById('superQuizTools')){
    const tools=document.createElement('div');tools.id='superQuizTools';tools.className='super-quiz-tools study-only';
    tools.innerHTML=`<div class="super-conf" aria-label="Pewność odpowiedzi">
      <span>Pewność:</span>
      <button type="button" data-conf="sure" onclick="superConfidence('sure')">😎 Pewny</button>
      <button type="button" data-conf="unsure" onclick="superConfidence('unsure')">🤔 Waham się</button>
      <button type="button" data-conf="guess" onclick="superConfidence('guess')">🎲 Strzał</button>
    </div><button type="button" class="secondary" onclick="superSpeakQuestion()">🔊 Czytaj pytanie</button>`;
    const answers=document.getElementById('answers');
    if(answers&&answers.parentNode)answers.parentNode.insertBefore(tools,answers);
  }
}
const _hide=window.hideMainPanels;
window.hideMainPanels=function(){if(_hide)_hide();hideSuper()};
const _back=window.backToMenu;
window.backToMenu=function(){hideSuper();if(_back)_back()};
document.addEventListener('keydown',e=>{
  const quiz=document.getElementById('quiz');
  if(!quiz||quiz.classList.contains('hidden'))return;
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
  const k=e.key.toLowerCase();
  const idx={'1':0,'2':1,'3':2,'4':3,a:0,b:1,c:2,d:3}[k];
  if(idx!==undefined){const btns=document.querySelectorAll('#answers .answer');if(btns[idx]&&!btns[idx].disabled){e.preventDefault();btns[idx].click()}return}
  if(k==='enter'){const n=document.getElementById('next');if(n&&!n.classList.contains('hidden')){e.preventDefault();n.click()}}
  else if(k==='f'&&typeof toggleFavorite==='function')toggleFavorite();
  else if(k==='r')superSpeakQuestion();
});
window.addEventListener('online',()=>toast('🟢 Online'));
window.addEventListener('offline',()=>toast('🔴 Offline — nauka działa dalej'));
window.addEventListener('DOMContentLoaded',()=>{setTimeout(ensureSuperUI,0);setTimeout(ensureSuperUI,600)});
window.SUPER_VERSION=SUPER_VERSION;
window.__superMetrics=metrics;
})();
