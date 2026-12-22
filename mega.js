/* UDT Trainer 7.8.1 — Mega PRO: wszystkie pomysły w jednej warstwie.
   Nie zmienia pytań, kluczy, SRS ani postępu. Nowe dane: state.mega + prefs globalne. */
(function(){
'use strict';
const MEGA_VERSION='7.8.1';
let elimMode=false, qTimer=null, qTimerLeft=0, recog=null, lastSpokenQid=null;

function mega(){
  if(!state.mega||typeof state.mega!=='object')state.mega={};
  const m=state.mega;
  m.flags=m.flags&&typeof m.flags==='object'?m.flags:{};
  m.hints=m.hints&&typeof m.hints==='object'?m.hints:{};
  m.voice=m.voice||{ok:0,n:0};
  return m;
}
function prefs(){
  let p={};try{p=JSON.parse(localStorage.getItem('udt_mega_prefs_v1')||'{}')}catch(e){}
  return Object.assign({autoRead:false,ttsRate:0.95,focus:false,sepia:false,dyslexia:false,oneHand:false,bigAnswers:false,reminder:true},p);
}
function savePrefs(p){try{localStorage.setItem('udt_mega_prefs_v1',JSON.stringify(p))}catch(e){}}
function esc(x){return typeof escapeHtml==='function'?escapeHtml(String(x??'')):String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function pct(a,b){return b?Math.round(a/b*100):0}
function toast(msg){
  let t=document.getElementById('superToast');
  if(!t){t=document.createElement('div');t.id='superToast';t.className='super-toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2800);
}
function saveMega(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain;charset=utf-8'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200);
}
function deptOf(q){return typeof mentorCategory==='function'?mentorCategory(q.q):'Inne'}
function correctText(q){return clean(q.correctText||q.a[q.correct]||'')}
function statsOf(q){return state.stats[q.id]||{}}
function superLog(){return (state.super&&Array.isArray(state.super.log))?state.super.log:[]}
function metrics(){
  const vals=QUESTIONS.map(q=>state.stats[q.id]).filter(Boolean);
  const attempts=vals.reduce((a,x)=>a+(+x.attempts||0),0),correct=vals.reduce((a,x)=>a+(+x.correct||0),0);
  const seen=QUESTIONS.filter(q=>(state.stats[q.id]?.attempts||0)>0).length;
  const status={mastered:0,learning:0,hard:0,unseen:0};
  QUESTIONS.forEach(q=>{const s=questionStatus(q);status[s]=(status[s]||0)+1});
  const sims=(state.history||[]).filter(h=>h.mode==='simulator'||h.mode==='exam');
  const due=typeof srsDueQuestions==='function'?srsDueQuestions().length:0;
  const log=superLog().filter(x=>x.sec);
  const times=log.map(x=>+x.sec).sort((a,b)=>a-b);
  const median=times.length?times[Math.floor(times.length/2)]:null;
  const avg=times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):null;
  const coverage=pct(seen,QUESTIONS.length),acc=pct(correct,attempts);
  const simAvg=sims.length?Math.round(sims.reduce((a,h)=>a+(+h.pct||0),0)/sims.length):null;
  const mastery=typeof masteryPercent==='function'?masteryPercent():0;
  const readiness=Math.round(coverage*.25+acc*.25+mastery*.3+(simAvg===null?acc:simAvg)*.2);
  return {attempts,correct,acc,seen,coverage,status,sims,simAvg,simPass:sims.filter(h=>h.pass).length,
    due,median,avg,mastery,readiness,
    today:typeof answersToday761==='function'?answersToday761():0,
    streak:typeof studyStreak==='function'?studyStreak():0,
    xp:+state.xp||0,level:typeof xpLevel==='function'?xpLevel():{level:1,pct:0,end:100}};
}
function smartPool(n,filter){
  let list=QUESTIONS.filter(filter||(()=>true));
  list.sort((a,b)=>(typeof smartWeight==='function'?smartWeight(b)-smartWeight(a):Math.random()-.5));
  return shuffle(list.slice(0,Math.max(n*2,n))).slice(0,n);
}
function startPool(pool,label){
  if(!pool.length){toast('Ta pula jest pusta — najpierw przerób kilka pytań.');return}
  document.getElementById('mode').value='learn';examSimulator=false;activeWeaknessSession=false;
  hideMega();startNew(pool);toast(label+': '+pool.length+' pytań');
}
function startExamPool(pool,label){
  if(pool.length<15){toast('Za mało pytań na egzamin z tej puli: masz '+pool.length+', trzeba 15.');return}
  const p=shuffle([...pool]).slice(0,15);
  document.getElementById('mode').value='exam';examSimulator=true;activeWeaknessSession=false;
  examAnswers={};examFlags=new Set();examStartedAt=Date.now();examDeadline=examStartedAt+30*60*1000;
  hideMega();startNew(p);if(typeof startExamTimer==='function')startExamTimer();
  toast(label+': '+p.length+' pytań, 30 minut, bez podpowiedzi');
}
function deptRows(){
  if(typeof departmentStats760!=='function')return [];
  return departmentStats760().filter(d=>d.total>0).sort((a,b)=>(a.pct??101)-(b.pct??101)||b.wrong-a.wrong);
}
function hasNumber(q){return /\d/.test(q.q+' '+correctText(q))}
function qotd(){
  const d=new Date(),seed=d.getFullYear()*372+(d.getMonth()+1)*31+d.getDate()+QUESTIONS.length;
  return QUESTIONS[seed%QUESTIONS.length];
}

window.megaSession=function(kind){
  const log=superLog();
  if(kind==='traps'){
    const ids=[...new Set(log.filter(x=>(x.conf==='sure'&&!x.ok)||(x.conf==='guess'&&x.ok)).map(x=>x.id))];
    startPool(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean).slice(0,20),'Pułapki pewności');
  }
  else if(kind==='confidentWrong'){
    const ids=[...new Set(log.filter(x=>x.conf==='sure'&&!x.ok).map(x=>x.id))];
    startPool(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean).slice(0,20),'Pewny, ale źle');
  }
  else if(kind==='slow'){
    const ids=[...new Set(log.filter(x=>+x.sec>=45).map(x=>x.id))];
    startPool(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean).slice(0,20),'Wolne pytania');
  }
  else if(kind==='fastWrong'){
    const ids=[...new Set(log.filter(x=>!x.ok&&+x.sec>0&&+x.sec<=6).map(x=>x.id))];
    startPool(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean).slice(0,20),'Szybkie strzały');
  }
  else if(kind==='numbers')startPool(smartPool(20,hasNumber),'Liczby i limity');
  else if(kind==='neverRight')startPool(smartPool(20,q=>{const s=statsOf(q);return s.attempts>0&&!s.correct}),'Nigdy niepoprawne');
  else if(kind==='almost')startPool(smartPool(20,q=>{const s=statsOf(q);return questionStatus(q)==='learning'&&s.attempts>=2&&s.correct/s.attempts>=.7}),'Prawie opanowane');
  else if(kind==='stale7')startPool(smartPool(20,q=>{const s=statsOf(q);return s.attempts&&s.lastAttempt&&Date.now()-s.lastAttempt>7*86400000}),'Nie widziane 7+ dni');
  else if(kind==='stale30')startPool(smartPool(20,q=>{const s=statsOf(q);return s.attempts&&s.lastAttempt&&Date.now()-s.lastAttempt>30*86400000}),'Nie widziane 30+ dni');
  else if(kind==='flagged')startPool(Object.keys(mega().flags).map(id=>QUESTIONS.find(q=>String(q.id)===id)).filter(Boolean),'Oflagowane do sprawdzenia');
  else if(kind==='hinted')startPool(smartPool(20,q=>(mega().hints[q.id]||0)>0),'Pytania z podpowiedzią');
  else if(kind==='qotd')startPool([qotd()],'Pytanie dnia');
  else if(kind==='comeback')startPool(smartPool(5),'Łagodny powrót');
  else if(kind==='roulette'){
    const depts=deptRows();if(!depts.length)return;
    const d=depts[Math.floor(Math.random()*depts.length)];
    startPool(smartPool(15,q=>deptOf(q)===d.name),'Ruletka działu: '+d.name);
  }
  else if(kind==='duet'){
    const depts=deptRows().filter(d=>d.total>=5).slice(0,2);
    if(!depts.length){toast('Brak danych o działach.');return}
    const names=depts.map(d=>d.name);
    startPool(smartPool(20,q=>names.includes(deptOf(q))),'Duet najsłabszych działów');
  }
  else if(kind==='examWeakDept'){
    const d=deptRows().filter(x=>x.total>=5)[0];
    if(!d){toast('Brak działu do egzaminu.');return}
    startExamPool(QUESTIONS.filter(q=>deptOf(q)===d.name),'Egzamin z działu '+d.name);
  }
  else if(kind==='examErrors')startExamPool(QUESTIONS.filter(q=>(statsOf(q).wrong||0)>0),'Egzamin z Twoich błędów');
  else if(kind==='examNumbers')startExamPool(QUESTIONS.filter(hasNumber),'Egzamin: liczby i limity');
  else if(kind==='examImages')startExamPool(QUESTIONS.filter(q=>!!q.img),'Egzamin z rysunkami');
};
window.megaLeitner=function(box){
  startPool(smartPool(20,q=>{const s=statsOf(q);return s.attempts>0&&Math.min(6,+s.srsLevel||0)===box}),'Pudełko Leitnera '+box);
};

/* --- eksporty Mega --- */
function ankiRows(list){
  return list.map(q=>{
    const front=('Pytanie '+q.id+' ('+deptOf(q)+')<br>'+esc(clean(q.q))+'<br>'+q.a.map((a,i)=>String.fromCharCode(65+i)+'. '+esc(clean(a))).join('<br>')).replace(/\t/g,' ');
    const back=('✅ '+esc(correctText(q))+(state.notes[q.id]?'<br>📝 '+esc(state.notes[q.id]):'')).replace(/\t/g,' ');
    return front+'\t'+back+'\tUDT '+esc(MACHINE_META[activeMachine].short)+' '+esc(deptOf(q)).replace(/\s+/g,'_');
  }).join('\n');
}
window.megaAnki=function(kind){
  let list=QUESTIONS;
  if(kind==='weak')list=QUESTIONS.filter(q=>(statsOf(q).wrong||0)>0);
  else if(kind==='fav')list=QUESTIONS.filter(q=>state.favorites.includes(q.id)||state.notes[q.id]);
  else if(kind==='hard')list=QUESTIONS.filter(q=>questionStatus(q)==='hard');
  if(!list.length){toast('Ta pula do Anki jest pusta.');return}
  download('udt-'+activeMachine+'-anki-'+kind+'.tsv',ankiRows(list),'text/tab-separated-values;charset=utf-8');
  toast('Anki: '+list.length+' kart. Importuj jako TSV, pola oddzielone tabulatorem.');
};
function printDoc(title,body){
  const w=window.open('','_blank');if(!w){alert('Przeglądarka zablokowała nowe okno.');return}
  w.document.write('<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#111;line-height:1.45}h1{font-size:22px}.q{border:1px solid #ccc;border-radius:10px;padding:12px;margin:10px 0;break-inside:avoid}.ok{color:#067a2e;font-weight:700}.note{background:#fff7d6;padding:8px;border-radius:8px}ol{margin:6px 0}</style></head><body>'+body+'</body></html>');
  w.document.close();w.focus();setTimeout(()=>w.print(),300);
}
window.megaPrintNumbers=function(){
  const list=QUESTIONS.filter(hasNumber).sort((a,b)=>deptOf(a).localeCompare(deptOf(b),'pl')||a.id-b.id).slice(0,100);
  printDoc('Ściąga liczb i limitów UDT','<h1>🔢 Ściąga liczb i limitów — '+esc(MACHINE_META[activeMachine].name)+'</h1><p>'+new Date().toLocaleString('pl-PL')+' • '+list.length+' pytań z liczbami w pytaniu lub poprawnej odpowiedzi</p>'+
    list.map(q=>'<div class="q"><b>'+esc(deptOf(q))+' • Pytanie '+q.id+'</b><p>'+esc(clean(q.q))+'</p><p class="ok">✅ '+esc(correctText(q))+'</p>'+(state.notes[q.id]?'<p class="note">📝 '+esc(state.notes[q.id])+'</p>':'')+'</div>').join(''));
};
window.megaPrintExam=function(){
  const list=shuffle([...QUESTIONS]).slice(0,15);
  printDoc('Arkusz egzaminacyjny UDT','<h1>🎓 Arkusz egzaminacyjny — '+esc(MACHINE_META[activeMachine].name)+'</h1><p>15 pytań • 30 minut • zaliczenie od 11/15 • '+new Date().toLocaleDateString('pl-PL')+'</p>'+
    list.map((q,i)=>'<div class="q"><b>'+(i+1)+'. (pytanie '+q.id+')</b><p>'+esc(clean(q.q))+'</p><ol type="A">'+q.a.map(a=>'<li>'+esc(clean(a))+'</li>').join('')+'</ol></div>').join('')+
    '<h1>Klucz odpowiedzi</h1><p>'+list.map((q,i)=>(i+1)+'. '+String.fromCharCode(65+q.correct)).join(' • ')+'</p>');
};
window.megaICS=function(){
  const days={};
  QUESTIONS.forEach(q=>{const s=statsOf(q);if(!s.attempts)return;
    const due=s.due?new Date(s.due):new Date();due.setHours(9,0,0,0);
    if(due.getTime()>Date.now()+14*86400000)return;
    const k=due.toISOString().slice(0,10);days[k]=(days[k]||0)+1;});
  const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  let ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//UDT Trainer//Mega PRO//PL\r\n';
  Object.entries(days).sort().forEach(([day,n])=>{
    const dt=day.replace(/-/g,'')+'T090000';
    ics+='BEGIN:VEVENT\r\nUID:udt-srs-'+activeMachine+'-'+day+'@udt-trainer\r\nDTSTAMP:'+stamp+'\r\nDTSTART:'+dt+'\r\nDURATION:PT30M\r\nSUMMARY:UDT powtórki SRS ('+n+' pytań) — '+MACHINE_META[activeMachine].name+'\r\nDESCRIPTION:Otwórz UDT Trainer i zrób powtórki SRS.\r\nEND:VEVENT\r\n';
  });
  ics+='END:VCALENDAR\r\n';
  download('udt-'+activeMachine+'-powtorki-srs.ics',ics,'text/calendar;charset=utf-8');
  toast('Kalendarz SRS: '+Object.keys(days).length+' dni z powtórkami (14 dni).');
};
function progressText(){
  const m=metrics();
  return '🏗️ UDT Trainer — '+MACHINE_META[activeMachine].name+'\n'+
    'Gotowość Mega: '+m.readiness+'% • pokrycie bazy '+m.coverage+'% ('+m.seen+'/'+QUESTIONS.length+')\n'+
    'Skuteczność: '+m.acc+'% • opanowanie '+m.mastery+'% • seria '+m.streak+' dni\n'+
    'Symulatory: '+m.sims.length+(m.simAvg===null?'':' (średnia '+m.simAvg+'%, zaliczone '+m.simPass+')')+'\n'+
    'Poziom '+m.level.level+' • '+m.xp+' XP • dziś '+m.today+' odpowiedzi';
}
window.megaShareProgress=async function(){
  const text=progressText();
  try{
    if(navigator.share){await navigator.share({title:'UDT Trainer — mój postęp',text});return}
    await navigator.clipboard.writeText(text);toast('Postęp skopiowany do schowka');
  }catch(e){toast('Nie udało się udostępnić — spróbuj raportu tygodniowego')}
};
window.megaWeeklyReport=function(){
  const m=metrics(),depts=deptRows().slice(0,5);
  const weekAgo=Date.now()-7*86400000;
  const sessions=(state.history||[]).filter(h=>new Date(h.date).getTime()>=weekAgo);
  const lines=['# Raport tygodniowy UDT — '+MACHINE_META[activeMachine].name,'',new Date().toLocaleString('pl-PL'),'',
    progressText(),'','Sesje w ostatnich 7 dniach: '+sessions.length,
    'Dni nauki w ostatnich 7 dniach: '+(state.studyDays||[]).filter(d=>new Date(d).getTime()>=weekAgo-86400000).length,'',
    '## Najsłabsze działy','',
    ...(depts.length?depts.map(d=>'- '+d.name+': '+(d.pct===null?'brak danych':d.pct+'%')+' ('+d.seen+'/'+d.total+', '+d.wrong+' błędów)') : ['- Brak danych']),
    '','## Następny krok','',
    m.due>0?'- Zrób zaległe powtórki SRS: '+m.due+' pytań.':'- Powtórki SRS na bieżąco. Dorzuć nowe pytania albo symulator.',
    '- Symulator UDT raz w tygodniu, bez podpowiedzi.'];
  download('udt-'+activeMachine+'-raport-tygodniowy.md',lines.join('\n'),'text/markdown;charset=utf-8');
};
window.megaExportFlags=function(){
  const ids=Object.keys(mega().flags);
  if(!ids.length){toast('Brak oflagowanych pytań. Flaguj w sesji przyciskiem 🚩.');return}
  const lines=['# Pytania do sprawdzenia — '+MACHINE_META[activeMachine].name,''];
  ids.forEach(id=>{const q=QUESTIONS.find(x=>String(x.id)===id);if(!q)return;
    lines.push('## Pytanie '+q.id+' ('+deptOf(q)+')','',clean(q.q),'','Poprawna: '+correctText(q),'','Oflagowano: '+new Date(mega().flags[id]).toLocaleString('pl-PL'),'');});
  download('udt-'+activeMachine+'-do-sprawdzenia.md',lines.join('\n'),'text/markdown;charset=utf-8');
};
window.megaClearFlags=function(){
  if(!confirm('Wyczyścić listę oflagowanych pytań w tym module?'))return;
  mega().flags={};saveMega();renderMega();toast('Flagi wyczyszczone');
};

/* --- narzędzia w sesji: podpowiedź, eliminacja, flaga, głos, minutnik --- */
window.megaHint=function(){
  if(examSimulator){toast('W symulatorze egzaminu nie ma podpowiedzi.');return}
  const q=pool&&pool[current];if(!q||answered)return;
  const btns=[...document.querySelectorAll('#answers .answer')];
  const wrong=btns.map((b,i)=>({b,i})).filter(x=>x.i!==q.correct&&!x.b.disabled&&!x.b.classList.contains('mega-eliminated'));
  if(wrong.length<=1){toast('Została tylko jedna błędna odpowiedź do odrzucenia.');return}
  const pick=wrong[Math.floor(Math.random()*wrong.length)];
  pick.b.disabled=true;pick.b.classList.add('mega-eliminated');
  const m=mega();m.hints[q.id]=(m.hints[q.id]||0)+1;saveMega();
  toast('💡 Podpowiedź: odrzuciłem jedną błędną odpowiedź. Dział: '+deptOf(q));
};
window.megaToggleElim=function(){
  elimMode=!elimMode;
  document.getElementById('megaElimBtn')?.classList.toggle('active',elimMode);
  toast(elimMode?'✂️ Tryb eliminacji: stukaj odpowiedzi, żeby je skreślać.':'Tryb eliminacji wyłączony');
};
document.addEventListener('click',e=>{
  if(!elimMode)return;
  const b=e.target.closest('#answers .answer');if(!b||b.disabled)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  b.classList.toggle('mega-eliminated');
},true);
window.megaFlag=function(){
  const q=pool&&pool[current];if(!q)return;
  const m=mega();
  if(m.flags[q.id]){delete m.flags[q.id];toast('🚩 Flaga zdjęta z pytania '+q.id)}
  else{m.flags[q.id]=Date.now();toast('🚩 Pytanie '+q.id+' oflagowane do sprawdzenia')}
  saveMega();syncFlagBtn();
};
function syncFlagBtn(){
  const q=pool&&pool[current],btn=document.getElementById('megaFlagBtn');
  if(btn)btn.textContent=q&&mega().flags[q.id]?'🚩 Oflagowane':'🚩 Do sprawdzenia';
}
window.megaMnemonic=function(){
  const ta=document.getElementById('noteText');if(!ta)return;
  if(!ta.value.trim())ta.value='Skojarzenie: \nPułapka: \nLiczba / zasada: ';
  ta.focus();ta.setSelectionRange(ta.value.indexOf(': ')+2,ta.value.indexOf(': ')+2);
};
window.megaSpeak=function(){
  const q=pool&&pool[current];if(!q)return;
  if(!('speechSynthesis'in window)){toast('Brak syntezatora mowy.');return}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance('Pytanie '+q.id+'. '+clean(q.q)+'. '+q.a.map((a,i)=>String.fromCharCode(65+i)+'. '+clean(a)).join('. '));
  u.lang='pl-PL';u.rate=prefs().ttsRate||0.95;speechSynthesis.speak(u);
};
window.megaVoiceAnswer=function(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('Ta przeglądarka nie obsługuje rozpoznawania mowy.');return}
  if(recog){try{recog.stop()}catch(e){}recog=null;return}
  recog=new SR();recog.lang='pl-PL';recog.interimResults=false;recog.maxAlternatives=3;
  toast('🎤 Powiedz: A, B, C albo D');
  recog.onresult=ev=>{
    const text=[...ev.results[0]].map(r=>r.transcript).join(' ').toLowerCase();
    const map=[[/\b(a|alfa)\b/,0],[/\b(b|be|beta)\b/,1],[/\b(c|ce)\b/,2],[/\b(d|de|delta)\b/,3]];
    const hit=map.find(([re])=>re.test(text));
    const m=mega();m.voice.n++;
    if(hit){
      const btns=document.querySelectorAll('#answers .answer');
      if(btns[hit[1]]&&!btns[hit[1]].disabled){m.voice.ok++;saveMega();btns[hit[1]].click();toast('🎤 Wybrano '+String.fromCharCode(65+hit[1]))}
    }else{saveMega();toast('🎤 Nie rozpoznałem litery. Usłyszałem: '+text)}
  };
  recog.onerror=()=>{toast('🎤 Mikrofon niedostępny albo brak zgody.');recog=null};
  recog.onend=()=>{recog=null};
  try{recog.start()}catch(e){toast('🎤 Nie udało się uruchomić mikrofonu.')}
};
window.megaQuestionTimer=function(sec){
  clearInterval(qTimer);qTimerLeft=sec;
  const el=document.getElementById('megaQTimer');
  const render=()=>{if(el)el.textContent='⏱️ '+qTimerLeft+' s'};
  render();
  qTimer=setInterval(()=>{
    qTimerLeft--;render();
    if(qTimerLeft<=0){clearInterval(qTimer);if(el)el.textContent='⏱️ Czas!';toast('⏱️ Minutnik pytania skończony — zdecyduj i jedź dalej.');if(navigator.vibrate)navigator.vibrate([80,50,80])}
  },1000);
};

/* --- preferencje i wygląd --- */
window.megaPref=function(key,val){
  const p=prefs();p[key]=val;savePrefs(p);applyPrefs();renderMega();
};
function applyPrefs(){
  const p=prefs(),root=document.documentElement;
  root.classList.toggle('mega-sepia',!!p.sepia);
  root.classList.toggle('mega-dyslexia',!!p.dyslexia);
  root.classList.toggle('mega-focus',!!p.focus);
  root.classList.toggle('mega-onehand',!!p.oneHand);
  root.classList.toggle('mega-biganswers',!!p.bigAnswers);
}
/* auto-czytanie pytania po zmianie numeru (tylko nauka, nie egzamin) */
setInterval(()=>{
  const p=prefs();if(!p.autoRead||examSimulator)return;
  const quiz=document.getElementById('quiz');
  if(!quiz||quiz.classList.contains('hidden')||!pool||!pool[current])return;
  const id=pool[current].id;
  if(id!==lastSpokenQid){lastSpokenQid=id;megaSpeak()}
},700);

/* --- analityka --- */
function heatmapHTML(){
  const days=new Set(state.studyDays||[]);
  const cells=[];
  for(let i=83;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    const k=typeof calendarDayKey==='function'?calendarDayKey(d):d.toISOString().slice(0,10);
    cells.push('<span class="mega-heat'+(days.has(k)?' on':'')+'" title="'+k+(days.has(k)?' — nauka':'')+'"></span>');
  }
  return '<div class="mega-heatmap" aria-label="Kalendarz nauki, ostatnie 84 dni">'+cells.join('')+'</div><p class="small">Ostatnie 84 dni. Zielony kwadrat = dzień nauki.</p>';
}
function trendHTML(){
  const hist=[...(state.history||[])].reverse().slice(-12);
  if(!hist.length)return '<p class="small">Brak ukończonych sesji — trend pojawi się po pierwszej.</p>';
  return '<div class="mega-trend">'+hist.map(h=>'<div><b>'+h.pct+'%</b><div class="mega-trend-bar" style="height:'+Math.max(6,Math.round(h.pct*.7))+'px"></div><span>'+new Date(h.date).toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit'})+'</span></div>').join('')+'</div>';
}
function leitnerHTML(){
  const boxes=[0,0,0,0,0,0,0];
  QUESTIONS.forEach(q=>{const s=statsOf(q);if(s.attempts)boxes[Math.min(6,+s.srsLevel||0)]++});
  return boxes.map((n,i)=>'<button class="secondary mega-box" onclick="megaLeitner('+i+')">Pudełko '+i+'<b>'+n+'</b><small>'+(i===0?'świeże błędy':i>=5?'prawie trwałe':'powtórki')+'</small></button>').join('');
}
function modulesHTML(){
  return Object.entries(MACHINE_META).map(([id,meta])=>{
    let st=null;try{st=JSON.parse(localStorage.getItem(meta.key)||'null')}catch(e){}
    if(id===activeMachine)st=state;
    const stats=st&&st.stats?Object.values(st.stats):[];
    const seen=stats.filter(x=>(+x.attempts||0)>0).length;
    const attempts=stats.reduce((a,x)=>a+(+x.attempts||0),0),correct=stats.reduce((a,x)=>a+(+x.correct||0),0);
    return '<div class="history-item"><span>'+meta.emoji+' <b>'+esc(meta.name)+'</b>'+(id===activeMachine?' (aktywny)':'')+'</span><b>'+seen+'/'+meta.questions.length+' • '+(attempts?pct(correct,attempts)+'%':'—')+'</b></div>';
  }).join('');
}
function badgesHTML(m){
  const badges=[
    ['🌱 Pierwsze 100 pytań',m.seen>=100],['📚 Połowa bazy',m.coverage>=50],['🏁 Cała baza przerobiona',m.coverage>=100],
    ['🎯 500 odpowiedzi',m.attempts>=500],['🔥 Seria 7 dni',m.streak>=7],['🎓 Zaliczony symulator',m.simPass>=1],
    ['🏆 3 zaliczone symulatory',m.simPass>=3],['🧠 SRS na czysto',m.attempts>0&&m.due===0],
    ['💎 Skuteczność 85%+',m.attempts>=50&&m.acc>=85],['⭐ Poziom 5',m.level.level>=5]
  ];
  return '<div class="mega-badges">'+badges.map(([label,ok])=>'<span class="'+(ok?'on':'')+'">'+(ok?'✅ ':'⬜ ')+label+'</span>').join('')+'</div>';
}
function bar(label,value,max,suffix){
  const p=max?Math.min(100,Math.round(value/max*100)):0;
  return '<div class="super-bar-row"><span>'+label+'</span><div class="progress"><div class="bar" style="width:'+p+'%"></div></div><b>'+value+(suffix||'')+'</b></div>';
}
function weeklyHTML(){
  const weekAgo=Date.now()-7*86400000;
  const days=(state.studyDays||[]).filter(d=>new Date(d).getTime()>=weekAgo-86400000).length;
  const sessions=(state.history||[]).filter(h=>new Date(h.date).getTime()>=weekAgo);
  const answers=sessions.reduce((a,h)=>a+(+h.count||0),0);
  return bar('🎯 Dni nauki w tygodniu',Math.min(days,5),5,'/5')+
         bar('🎯 Odpowiedzi w sesjach tygodnia',Math.min(answers,100),100,'/100')+
         bar('🎯 Sesje w tygodniu',Math.min(sessions.length,7),7,'/7');
}
function gapDays(){
  const days=[...(state.studyDays||[])].sort();
  if(!days.length)return null;
  const last=new Date(days[days.length-1]+'T12:00:00');
  return Math.floor((Date.now()-last.getTime())/86400000);
}
function backupInfo(){
  let last=0;try{last=+localStorage.getItem('udt_mega_last_export')||0}catch(e){}
  if(!last)return 'Nie pamiętam eksportu kopii z tego urządzenia. Zrób kopię wszystkich modułów w Centrum PRO.';
  const days=Math.floor((Date.now()-last)/86400000);
  return days===0?'Kopia eksportowana dziś.':days===1?'Kopia eksportowana wczoraj.':'Ostatnia kopia: '+days+' dni temu.'+(days>=7?' Czas na nową.':'');
}
/* automatyczna migawka raz w tygodniu (ten sam format co Centrum PRO) */
function autoSnapshot(){
  try{
    const last=+localStorage.getItem('udt_mega_last_snapshot')||0;
    if(Date.now()-last<7*86400000)return;
    const modules={};
    for(const [id,meta] of Object.entries(MACHINE_META)){
      try{modules[id]=JSON.parse(localStorage.getItem(meta.key)||'null')}catch(e){modules[id]=null}
    }
    modules[activeMachine]=state;
    const list=JSON.parse(localStorage.getItem('udt_super_snapshots_v1')||'[]');
    list.unshift({at:new Date().toISOString(),payload:{app:'UDT Trainer',version:MEGA_VERSION,exportedAt:new Date().toISOString(),activeMachine,modules}});
    localStorage.setItem('udt_super_snapshots_v1',JSON.stringify(list.slice(0,3)));
    localStorage.setItem('udt_mega_last_snapshot',String(Date.now()));
  }catch(e){}
}

function renderMega(){
  const panel=document.getElementById('megaPanel');if(!panel)return;
  const m=metrics(),p=prefs(),q=qotd(),gap=gapDays();
  const examInfo=typeof examDateInfo==='function'?examDateInfo():null;
  const flagCount=Object.keys(mega().flags).length;
  panel.innerHTML=`
  <div class="toolbar"><div><h1>🧨 Mega PRO</h1><div class="small">${esc(MACHINE_META[activeMachine].name)} • wszystkie pomysły, których nie było w Centrum PRO • wersja ${MEGA_VERSION}</div></div>
  <button class="secondary" onclick="backToMenu()">Zamknij</button></div>

  <section class="super-hero">
    <div><span>Gotowość Mega</span><b>${m.readiness}%</b><small>pokrycie + skuteczność + opanowanie + symulatory</small></div>
    <div><span>Poziom</span><b>${m.level.level}</b><small>${m.xp} XP • postęp poziomu ${m.level.pct}%</small></div>
    <div><span>Tempo odpowiedzi</span><b>${m.median===null?'—':m.median+' s'}</b><small>mediana${m.avg===null?'':' • średnia '+m.avg+' s'} (dziennik PRO)</small></div>
    <div><span>Termin egzaminu</span><b>${examInfo&&examInfo.raw?esc(examInfo.label):'—'}</b><small>${examInfo&&examInfo.raw?esc(examInfo.dateLabel):'ustaw datę w ustawieniach Mentora'}</small></div>
  </section>
  ${bar('Postęp poziomu '+m.level.level,m.level.pct,100,'%')}
  ${gap!==null&&gap>=3?'<div class="feedback" style="display:block">🌱 Przerwa '+gap+' dni. Bez spiny: łagodny powrót to 5 pytań. <button onclick="megaSession(\'comeback\')">Zrób 5 pytań</button></div>':''}
  <p class="small">💾 ${esc(backupInfo())} Migawka bezpieczeństwa robi się sama raz w tygodniu.</p>

  <h2>🆕 Nowe sesje Mega</h2>
  <div class="super-grid">
    <button onclick="megaSession('traps')">🪤 Pułapki pewności<small>pewny-źle + strzał-dobrze</small></button>
    <button onclick="megaSession('confidentWrong')">😎❌ Pewny, ale źle<small>najgroźniejsze błędy</small></button>
    <button onclick="megaSession('slow')">🐢 Wolne pytania<small>45+ sekund namysłu</small></button>
    <button onclick="megaSession('fastWrong')">⚡ Szybkie strzały<small>błąd w 6 sekund</small></button>
    <button onclick="megaSession('numbers')">🔢 Liczby i limity<small>wartości, kąty, odległości</small></button>
    <button onclick="megaSession('neverRight')">🧱 Nigdy niepoprawne<small>ani razu dobrze</small></button>
    <button onclick="megaSession('almost')">🌤️ Prawie opanowane<small>domknij je na zielono</small></button>
    <button onclick="megaSession('stale7')">🕸️ Nie widziane 7+ dni<small>odkurzanie pamięci</small></button>
    <button onclick="megaSession('stale30')">🏚️ Nie widziane 30+ dni<small>głębokie odkurzanie</small></button>
    <button onclick="megaSession('roulette')">🎲 Ruletka działu<small>losowy dział, 15 pytań</small></button>
    <button onclick="megaSession('duet')">👯 Duet najsłabszych<small>dwa działy naraz</small></button>
    <button onclick="megaSession('hinted')">💡 Z podpowiedzią<small>pytania, gdzie brałeś hint</small></button>
    <button onclick="megaSession('flagged')">🚩 Oflagowane (${flagCount})<small>do sprawdzenia</small></button>
    <button onclick="megaSession('qotd')">📅 Pytanie dnia<small>nr ${q.id}, to samo przez cały dzień</small></button>
  </div>

  <h2>🎓 Egzaminy tematyczne (15 pytań, 30 min, bez podpowiedzi)</h2>
  <div class="super-grid">
    <button onclick="megaSession('examWeakDept')">🎯 Z najsłabszego działu<small>pełny rygor egzaminu</small></button>
    <button onclick="megaSession('examErrors')">🩹 Z Twoich błędów<small>tylko mylone pytania</small></button>
    <button onclick="megaSession('examNumbers')">🔢 Liczby i limity<small>egzamin z wartości</small></button>
    <button onclick="megaSession('examImages')">🖼️ Z rysunkami<small>diagramy pod presją</small></button>
  </div>

  <h2>📦 Pudełka Leitnera (SRS)</h2>
  <p class="small">Stuknij pudełko, żeby zrobić sesję tylko z niego. Wyższe pudełko = trwalsza pamięć.</p>
  <div class="mega-boxes">${leitnerHTML()}</div>

  <h2>📅 Pytanie dnia</h2>
  <div class="super-flash-card"><div class="small">Pytanie ${q.id} • ${esc(deptOf(q))}</div><h3>${esc(clean(q.q))}</h3>
  <div class="row"><button onclick="megaSession('qotd')">Odpowiedz</button><button class="secondary" onclick="hideMega();openQuestionDetail(${q.id})">Podgląd w Bazie</button></div></div>

  <h2>🏆 Wyzwanie tygodnia i odznaki Mega</h2>
  ${weeklyHTML()}
  ${badgesHTML(m)}

  <h2>📈 Analityka</h2>
  <h3>Kalendarz nauki</h3>${heatmapHTML()}
  <h3>Trend ostatnich sesji</h3>${trendHTML()}
  <h3>Wszystkie moduły</h3>${modulesHTML()}

  <h2>🧰 Narzędzia w sesji</h2>
  <p class="small">W trakcie nauki (nie w symulatorze) masz teraz pod odpowiedziami: <b>💡 Podpowiedź</b> (odrzuca jedną błędną odpowiedź i pokazuje dział), <b>✂️ Eliminacja</b> (skreślanie odpowiedzi stuknięciem), <b>🚩 Do sprawdzenia</b> (flaga słabego wyjaśnienia), <b>🎤 Odpowiedź głosem</b> (powiedz A/B/C/D), <b>⏱️ Minutnik pytania</b> 30/60 s oraz <b>🧠 Szablon notatki</b> (skojarzenie / pułapka / liczba). Głosem wybrano dotąd ${mega().voice.ok}/${mega().voice.n} odpowiedzi.</p>

  <h2>♿ Wygląd i wygoda Mega</h2>
  <div class="super-grid">
    <button class="secondary" onclick="megaPref('autoRead',!${p.autoRead})">${p.autoRead?'✅':'⬜'} Auto-czytanie pytań<small>lektor sam czyta każde pytanie</small></button>
    <button class="secondary" onclick="megaPref('ttsRate',${p.ttsRate>=1.15?0.8:+(p.ttsRate+0.15).toFixed(2)})">🔊 Tempo lektora: ${p.ttsRate}×<small>stuknij, żeby zmienić</small></button>
    <button class="secondary" onclick="megaPref('focus',!${p.focus})">${p.focus?'✅':'⬜'} Tryb fokus<small>ukrywa ozdobniki w sesji</small></button>
    <button class="secondary" onclick="megaPref('bigAnswers',!${p.bigAnswers})">${p.bigAnswers?'✅':'⬜'} Wielkie przyciski odpowiedzi</button>
    <button class="secondary" onclick="megaPref('oneHand',!${p.oneHand})">${p.oneHand?'✅':'⬜'} Jedna ręka<small>odpowiedzi niżej, pod kciuk</small></button>
    <button class="secondary" onclick="megaPref('sepia',!${p.sepia})">${p.sepia?'✅':'⬜'} Sepia<small>cieplejszy ekran na wieczór</small></button>
    <button class="secondary" onclick="megaPref('dyslexia',!${p.dyslexia})">${p.dyslexia?'✅':'⬜'} Czytelny tekst<small>większe odstępy liter i linii</small></button>
    <button class="secondary" onclick="megaPref('reminder',!${p.reminder})">${p.reminder?'✅':'⬜'} Przypomnienie o nauce<small>baner, gdy dziś jeszcze nic</small></button>
  </div>

  <h2>📤 Eksporty Mega</h2>
  <div class="super-grid">
    <button onclick="megaAnki('weak')">🃏 Anki: moje błędy<small>plik TSV do importu</small></button>
    <button class="secondary" onclick="megaAnki('hard')">🃏 Anki: trudne</button>
    <button class="secondary" onclick="megaAnki('fav')">🃏 Anki: ulubione + notatki</button>
    <button class="secondary" onclick="megaAnki('all')">🃏 Anki: cała baza</button>
    <button onclick="megaPrintNumbers()">🔢 Ściąga liczb i limitów<small>do druku / PDF</small></button>
    <button class="secondary" onclick="megaPrintExam()">🖨️ Arkusz egzaminacyjny<small>15 pytań + klucz</small></button>
    <button class="secondary" onclick="megaICS()">📅 Kalendarz powtórek .ics<small>14 dni SRS do kalendarza</small></button>
    <button class="secondary" onclick="megaWeeklyReport()">📋 Raport tygodniowy<small>plik Markdown</small></button>
    <button class="secondary" onclick="megaShareProgress()">📣 Udostępnij postęp<small>tekst do wysłania</small></button>
    <button class="secondary" onclick="megaExportFlags()">🚩 Lista do sprawdzenia (${flagCount})<small>eksport Markdown</small></button>
    <button class="secondary" onclick="megaClearFlags()">🧹 Wyczyść flagi</button>
  </div>
  <p class="small">Kopie zapasowe, CSV, notatki i ściąga słabości są w Centrum PRO. Mega dokłada Anki, kalendarz, arkusz i raport.</p>`;
}
function hideMega(){document.getElementById('megaPanel')?.classList.add('hidden')}
window.hideMega=hideMega;
window.showMega=function(){
  ensureMegaUI();
  if(typeof hideMainPanels==='function')hideMainPanels();
  document.getElementById('superPanel')?.classList.add('hidden');
  hideMega();
  const panel=document.getElementById('megaPanel');panel.classList.remove('hidden');
  renderMega();window.scrollTo({top:0,behavior:'auto'});
};
function ensureMegaUI(){
  mega();applyPrefs();
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('megaPanel')){
    const el=document.createElement('div');el.id='megaPanel';el.className='card hidden super-panel mega-panel';
    app.insertBefore(el,footer);
  }
  const dash=document.getElementById('dashboard');
  if(dash&&!document.getElementById('megaHomeBtn')){
    const btn=document.createElement('button');
    btn.id='megaHomeBtn';btn.className='mega-home-btn';btn.onclick=()=>showMega();
    btn.innerHTML='🧨 Mega PRO<small>pułapki pewności • egzaminy tematyczne • Anki • głos • analityka</small>';
    const superBtn=document.getElementById('superHomeBtn');
    if(superBtn&&superBtn.parentNode===dash)dash.insertBefore(btn,superBtn.nextSibling);
    else{const cont=document.getElementById('homeContinueBtn');if(cont&&cont.parentNode===dash)dash.insertBefore(btn,cont.nextSibling);else dash.prepend(btn)}
  }
  // przypomnienie o nauce na Starcie
  if(dash&&prefs().reminder&&!document.getElementById('megaReminder')){
    const today=typeof todayKey==='function'?todayKey():'';
    const studied=(state.studyDays||[]).includes(today);
    const dismissed=(()=>{try{return localStorage.getItem('udt_mega_reminder_dismissed')===today}catch(e){return false}})();
    if(!studied&&!dismissed&&(state.studyDays||[]).length){
      const el=document.createElement('div');el.id='megaReminder';el.className='mega-reminder';
      el.innerHTML='🌱 Dziś jeszcze bez nauki. Mikro-sesja 5 pytań wystarczy, żeby seria żyła. <button onclick="megaSession(\'comeback\')">5 pytań</button> <button class="secondary" onclick="megaDismissReminder()">Nie dziś</button>';
      dash.prepend(el);
    }
  }
  // narzędzia w sesji
  const answers=document.getElementById('answers');
  if(answers&&answers.parentNode&&!document.getElementById('megaQuizTools')){
    const tools=document.createElement('div');tools.id='megaQuizTools';tools.className='super-quiz-tools study-only mega-tools';
    tools.innerHTML=
      '<button type="button" class="secondary" onclick="megaHint()">💡 Podpowiedź</button>'+
      '<button type="button" class="secondary" id="megaElimBtn" onclick="megaToggleElim()">✂️ Eliminacja</button>'+
      '<button type="button" class="secondary" id="megaFlagBtn" onclick="megaFlag()">🚩 Do sprawdzenia</button>'+
      '<button type="button" class="secondary" onclick="megaVoiceAnswer()">🎤 Odpowiedź głosem</button>'+
      '<button type="button" class="secondary" onclick="megaQuestionTimer(30)">⏱️ 30 s</button>'+
      '<button type="button" class="secondary" onclick="megaQuestionTimer(60)">⏱️ 60 s</button>'+
      '<span id="megaQTimer" class="small"></span>'+
      '<button type="button" class="secondary" onclick="megaMnemonic()">🧠 Szablon notatki</button>';
    answers.parentNode.insertBefore(tools,answers.nextSibling);
  }
  syncFlagBtn();
}
window.megaDismissReminder=function(){
  try{localStorage.setItem('udt_mega_reminder_dismissed',typeof todayKey==='function'?todayKey():'')}catch(e){}
  document.getElementById('megaReminder')?.remove();
};
/* integracja z nawigacją aplikacji */
const _hide=window.hideMainPanels;
window.hideMainPanels=function(){if(_hide)_hide();hideMega()};
const _back=window.backToMenu;
window.backToMenu=function(){hideMega();if(_back)_back()};
/* zapamiętaj eksport kopii z Centrum PRO do przypomnienia o backupie */
if(typeof window.superExportAll==='function'){
  const _exp=window.superExportAll;
  window.superExportAll=function(){try{localStorage.setItem('udt_mega_last_export',String(Date.now()))}catch(e){}return _exp()};
}
/* po odpowiedzi odśwież flagę i zatrzymaj minutnik pytania */
if(typeof addAnswerEffect==='function'){
  addAnswerEffect(()=>{clearInterval(qTimer);const el=document.getElementById('megaQTimer');if(el)el.textContent='';elimMode=false;document.getElementById('megaElimBtn')?.classList.remove('active');syncFlagBtn()});
}
document.addEventListener('keydown',e=>{
  const quiz=document.getElementById('quiz');
  if(!quiz||quiz.classList.contains('hidden')||examSimulator)return;
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
  const k=e.key.toLowerCase();
  if(k==='h')megaHint();
  else if(k==='x')megaToggleElim();
  else if(k==='g')megaFlag();
});
window.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{ensureMegaUI();autoSnapshot()},0);setTimeout(ensureMegaUI,700)});
window.MEGA_VERSION=MEGA_VERSION;
window.__megaMetrics=metrics;
})();
