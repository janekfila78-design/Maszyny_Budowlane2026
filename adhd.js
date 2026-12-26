/* UDT Trainer 8.2.0 — przebudowa ADHD + wózki I/II WJO + zbiorowy raport dla Muse.
   Zasada jak poprzednie warstwy: nie zmienia pytań, kluczy odpowiedzi ani
   zapisanych postępów. Nowe dane żyją addytywnie w state.adhd (bieżący moduł).
   Sesje idą przez istniejące startNew()/choose(), więc odpowiedzi zapisują
   się do SRS i statystyk dokładnie tak samo jak w zwykłej nauce. */
(function(){
'use strict';
const ADHD_VERSION='8.2.0';
const MODES={
  blitz:{icon:'⚡',name:'Błyskawica',desc:'10 pytań, timer na pytanie, dźwięk i wibracja od razu.'},
  boss:{icon:'👹',name:'Boss działu',desc:'20 pytań z najsłabszego działu. Dobre odpowiedzi zbijają pasek życia bossa.'},
  repair:{icon:'🩹',name:'Naprawa błędów',desc:'Błędne pytanie wraca po 3 innych, aż pokonasz je 2 razy.'},
  hard:{icon:'🧗',name:'Trudne pytania',desc:'Osobna pula: czyste błędy, pijawki i najniższa skuteczność. Wyjaśnienie krok po kroku.'}
};
let session=null;          // bieżąca sesja ADHD albo null
let pendingKind=null;      // tryb ustawiony przez starter przed startNew()
let pendingConf=null;      // pewność bieżącego pytania (przechwycona z superConfidence)
let timerHandle=null,timerLeft=0,timerTotal=0,questionShownAt=0;
let breakHandle=null,breakLeft=0;
let recognition=null;

function adhd(){
  if(!state.adhd||typeof state.adhd!=='object')state.adhd={};
  const a=state.adhd;
  a.prefs=Object.assign({sound:true,vibrate:true,seconds:20,voiceAuto:false,aggregateRange:'7d'},a.prefs||{});
  a.sessions=Array.isArray(a.sessions)?a.sessions:[];
  a.cleanErrors=a.cleanErrors&&typeof a.cleanErrors==='object'?a.cleanErrors:{};
  a.totals=Object.assign({points:0,calibrationPoints:0,answers:0,cleanErrors:0,bossesDefeated:0,repaired:0},a.totals||{});
  return a;
}
function saveAdhd(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function esc(x){return typeof escapeHtml==='function'?escapeHtml(String(x??'')):String(x??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function pct(a,b){return b?Math.round(a/b*100):0}
function deptOf(q){return typeof mentorCategory==='function'?mentorCategory(q.q):'Pozostałe'}
function correctText(q){return clean(q.correctText||q.a[q.correct]||'')}
function statsOf(q){return state.stats[q.id]||{}}
function toast(msg){
  let t=document.getElementById('superToast');
  if(!t){t=document.createElement('div');t.id='superToast';t.className='super-toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3000);
}
function feedbackFx(ok){
  const p=adhd().prefs;
  if(p.vibrate&&navigator.vibrate){try{navigator.vibrate(ok?45:[70,40,70])}catch(e){}}
  if(!p.sound)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const ctx=feedbackFx._c||(feedbackFx._c=new C());
    if(ctx.state==='suspended')ctx.resume();
    const notes=ok?[880,1320]:[220,165];
    notes.forEach((f,i)=>{
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.09;
      o.frequency.value=f;g.gain.setValueAtTime(.07,t);
      g.gain.exponentialRampToValueAtTime(.001,t+.16);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.18);
    });
  }catch(e){}
}

/* ---------- pule pytań ---------- */
function smartPool(n,filter){
  let list=QUESTIONS.filter(filter||(()=>true));
  list.sort((a,b)=>(typeof smartWeight==='function'?smartWeight(b)-smartWeight(a):Math.random()-.5));
  return shuffle(list.slice(0,Math.max(n*2,n))).slice(0,n);
}
function weakestDept(){
  if(typeof departmentStats760!=='function')return null;
  const depts=departmentStats760();
  return depts.find(d=>d.weakest)||depts.filter(d=>d.total>=5).sort((a,b)=>(a.pct??101)-(b.pct??101))[0]||null;
}
function hardPoolList(){
  const clean=adhd().cleanErrors;
  return QUESTIONS.map(q=>{
    const s=statsOf(q),att=+s.attempts||0,wrong=+s.wrong||0;
    const acc=att?(+s.correct||0)/att:1;
    const cleanN=+(clean[q.id]&&clean[q.id].n)||0;
    let score=0;
    if(cleanN)score+=100+cleanN*20;
    if(wrong>=4&&acc<.6)score+=80;
    if(att>=2&&acc<.6)score+=50+(0.6-acc)*100;
    if(wrong>=2)score+=wrong*8;
    return {q,score,att,wrong,acc,cleanN};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.wrong-a.wrong||a.q.id-b.q.id);
}
function poolFor(kind){
  if(kind==='blitz')return smartPool(10);
  if(kind==='boss'){
    const d=weakestDept();
    let pool=(d&&typeof departmentPool760==='function')?departmentPool760(d.name,20):[];
    if(pool.length<20){
      const seen=new Set(pool.map(q=>q.id));
      pool=pool.concat(smartPool(20-pool.length,q=>!seen.has(q.id)));
    }
    return pool.slice(0,20);
  }
  if(kind==='repair'){
    const wrong=smartPool(12,q=>(statsOf(q).wrong||0)>0);
    return wrong.length?wrong:smartPool(12);
  }
  if(kind==='hard'){
    const hard=hardPoolList().slice(0,20).map(x=>x.q);
    return hard.length?shuffle(hard):smartPool(20,q=>(statsOf(q).wrong||0)>0);
  }
  return smartPool(10);
}

/* ---------- start sesji ---------- */
function deptSnapshot(){
  const map={};
  if(typeof departmentStats760==='function'){
    departmentStats760().forEach(d=>{map[d.name]={pct:d.pct,seen:d.seen,attempts:d.attempts,wrong:d.wrong,total:d.total}});
  }
  return map;
}
window.adhdStart=function(kind){
  if(!MODES[kind])return;
  const pool=poolFor(kind);
  if(!pool.length){toast('Ta pula jest pusta — najpierw przerób kilka pytań.');return}
  hideAdhdPanel();
  document.getElementById('mode').value='learn';
  examSimulator=false;activeWeaknessSession=false;
  pendingKind=kind;
  startNew(pool);
  toast(MODES[kind].icon+' '+MODES[kind].name+': '+pool.length+' pytań');
};
function beginSession(kind){
  const d=kind==='boss'?weakestDept():null;
  session={
    kind,startedAt:Date.now(),points:0,calibrationPoints:0,calibrationMax:0,
    streak:0,bestStreak:0,wrongStreak:0,maxWrongStreak:0,timeouts:0,
    conf:{sure:{n:0,ok:0},unsure:{n:0,ok:0},guess:{n:0,ok:0},none:{n:0,ok:0}},
    cleanErrors:[],log:[],bossDept:d?d.name:null,bossHp:15,bossMax:15,bossDefeated:false,
    repairDefeats:{},repairInserted:0,repairedIds:new Set(),
    deptBefore:deptSnapshot(),finished:false
  };
}
const _startNew=window.startNew;
window.startNew=function(customPool){
  const kind=pendingKind;pendingKind=null;
  stopTimer();hideHardStop();
  if(kind)beginSession(kind);else session=null;
  _startNew(customPool);
  updateHud();
};

/* ---------- HUD w sesji ---------- */
function ensureHud(){
  const quiz=document.getElementById('quiz');
  if(!quiz||document.getElementById('adhdHud'))return;
  const hud=document.createElement('div');
  hud.id='adhdHud';hud.className='adhd-hud hidden';
  const firstCard=quiz.querySelector('.card');
  if(firstCard)quiz.insertBefore(hud,firstCard.nextSibling);else quiz.prepend(hud);
}
function multiplier(){return session?Math.min(5,1+Math.floor(session.streak/3)):1}
function updateHud(){
  ensureHud();
  const hud=document.getElementById('adhdHud');if(!hud)return;
  if(!session){hud.classList.add('hidden');hud.innerHTML='';return}
  const m=MODES[session.kind];
  let extra='';
  if(session.kind==='boss'){
    const hpPct=Math.max(0,Math.round(session.bossHp/session.bossMax*100));
    extra=`<div class="adhd-boss"><span>👹 Boss: ${esc(session.bossDept||'najsłabszy dział')} — HP ${Math.max(0,session.bossHp)}/${session.bossMax}${session.bossDefeated?' — POKONANY 🏆':''}</span><div class="progress adhd-boss-bar"><div class="bar" style="width:${hpPct}%"></div></div></div>`;
  }
  if(session.kind==='repair'){
    const open=Object.entries(session.repairDefeats).filter(([,n])=>n<2).length;
    extra=`<div class="adhd-sub">🩹 Do pokonania 2×: ${open} • naprawione: ${session.repairedIds.size}</div>`;
  }
  hud.classList.remove('hidden');
  hud.innerHTML=`
    <div class="adhd-hud-row">
      <b>${m.icon} ${m.name}</b>
      <span>⭐ ${session.points} pkt</span>
      <span>🔥 seria ${session.streak} • mnożnik ×${multiplier()}</span>
      <span id="adhdTimer" class="adhd-timer">${session.kind==='blitz'?timerLeft+' s':''}</span>
    </div>${extra}
    <div class="adhd-hud-row adhd-tools">
      <button type="button" class="secondary mini-btn" onclick="adhdSpeak()">🔊 Czytaj</button>
      <button type="button" class="secondary mini-btn" onclick="adhdListen()">🎤 Odpowiedz głosem</button>
      <button type="button" class="secondary mini-btn" onclick="adhdTogglePref('sound')">${adhd().prefs.sound?'🔔 Dźwięk: WŁ':'🔕 Dźwięk: WYŁ'}</button>
      <button type="button" class="secondary mini-btn" onclick="adhdTogglePref('vibrate')">${adhd().prefs.vibrate?'📳 Wibracja: WŁ':'📴 Wibracja: WYŁ'}</button>
      <span id="adhdVoiceStatus" class="small"></span>
    </div>`;
}
window.adhdTogglePref=function(key){
  const p=adhd().prefs;p[key]=!p[key];saveAdhd();updateHud();renderAdhdPanel();
};

/* ---------- timer błyskawicy ---------- */
function stopTimer(){if(timerHandle){clearInterval(timerHandle);timerHandle=null}}
function startTimer(){
  stopTimer();
  if(!session||session.kind!=='blitz')return;
  timerTotal=Math.max(5,Math.min(60,+adhd().prefs.seconds||20));
  timerLeft=timerTotal;
  const tick=()=>{
    const el=document.getElementById('adhdTimer');
    if(el){el.textContent=timerLeft+' s';el.classList.toggle('adhd-timer-danger',timerLeft<=5)}
    if(timerLeft<=0){stopTimer();onTimeout();return}
    timerLeft--;
  };
  tick();
  timerHandle=setInterval(tick,1000);
}
function onTimeout(){
  if(!session||answered||examSimulator)return;
  const item=pool[current];if(!item)return;
  session.timeouts++;
  const wrongIdx=item.a.findIndex((_,i)=>i!==item.correct);
  toast('⏱️ Czas minął — liczę jako błąd i pokazuję wyjaśnienie.');
  choose(wrongIdx<0?0:wrongIdx);
  const fb=document.getElementById('feedback');
  if(fb)fb.textContent='⏱️ Czas minął. '+fb.textContent;
}

/* ---------- render: reset pewności, timer, HUD ---------- */
const _render=window.render;
window.render=function(){
  pendingConf=null;
  questionShownAt=Date.now();
  _render();
  updateHud();
  startTimer();
  if(session&&adhd().prefs.voiceAuto)setTimeout(()=>adhdSpeak(true),250);
};

/* przechwycenie pewności, zanim super.js ją wyczyści */
const _superConfidence=window.superConfidence;
if(typeof _superConfidence==='function'){
  window.superConfidence=function(v){pendingConf=v;_superConfidence(v)};
}

/* ---------- wyjaśnienie w jednym zdaniu + mnemotechnika ---------- */
function oneSentenceExplanation(q,idx){
  let why='',memory='';
  try{const d=teachingExplanation(q);why=d.why||'';memory=d.memory||''}catch(e){}
  if(!why){try{why=learningAssistantData(q,idx).short||''}catch(e){}}
  const first=String(why).split(/(?<=[.!?])\s+/)[0]||'';
  return {sentence:first||('Poprawna odpowiedź: '+correctText(q)+'.'),memory};
}
function mnemonicFor(q){
  const all=(clean(q.q)+' '+correctText(q)).toLowerCase();
  if(/110\s*kv|linii napowietrznej|elektroenergetycznej/.test(all)){
    return 'Ciąg odległości 3–5–10–15–30 m, granice włącznie: 110 kV to jeszcze 15 m, 30 m dopiero powyżej 110 kV.';
  }
  if(/\bnie wolno\b|\bzabronion|\bniedopuszczaln/.test(all)){
    return 'Słowo graniczne „nie wolno / zabronione” czytaj pierwsze — ono zwykle rozstrzyga odpowiedź.';
  }
  const num=correctText(q).match(/-?\d+(?:[.,]\d+)?\s*(?:m|cm|mm|kg|t|°|%|s|min|h|kv|v|a)?/i);
  if(num&&correctText(q).length<=70){
    return 'Liczba do zapamiętania z tego pytania: '+num[0].trim()+' — powiedz ją na głos razem z jednostką.';
  }
  return '';
}
function showExplanationBox(item,idx,isGood){
  document.getElementById('adhdExplain')?.remove();
  if(isGood&&session?.kind!=='hard')return;
  const fb=document.getElementById('feedback');if(!fb)return;
  const {sentence,memory}=oneSentenceExplanation(item,idx);
  const mnemo=mnemonicFor(item);
  const box=document.createElement('div');
  box.id='adhdExplain';box.className='adhd-explain';
  if(session?.kind==='hard'&&!isGood){
    box.innerHTML=`<b>🧗 Trudne pytanie — krok po kroku</b>
      <ol>
        <li>Przeczytaj pytanie jeszcze raz i zaznacz słowo graniczne albo liczbę.</li>
        <li>Odrzuć odpowiedź, którą wybrałeś: ${esc(clean(item.a[idx]||''))} — to była pułapka tego pytania.</li>
        <li>Poprawna: <b>${esc(correctText(item))}</b>. ${esc(sentence)}</li>
        ${memory?`<li>🧠 ${esc(memory)}</li>`:''}
        ${mnemo?`<li>🎯 ${esc(mnemo)}</li>`:''}
      </ol>`;
  }else{
    box.innerHTML=`<b>💡 W jednym zdaniu:</b> ${esc(sentence)}
      ${memory?`<div>🧠 ${esc(memory)}</div>`:''}
      ${mnemo?`<div>🎯 ${esc(mnemo)}</div>`:''}`;
  }
  fb.insertAdjacentElement('afterend',box);
}

/* ---------- efekty po odpowiedzi ---------- */
function calibrationPoints(conf,isGood){
  if(conf==='sure')return isGood?5:0;
  if(conf==='unsure')return isGood?2:2;
  if(conf==='guess')return 1;
  return 0;
}
function insertRepair(item){
  if(!session||session.repairInserted>=40)return false;
  const at=Math.min(pool.length,current+4); // po 3 innych pytaniach
  pool.splice(at,0,item);
  session.repairInserted++;
  return true;
}
if(typeof addAnswerEffect==='function'){
  addAnswerEffect(({item,idx,isGood,elapsed})=>{
    if(examSimulator||mode!=='learn')return;
    stopTimer();
    const conf=pendingConf||'none';
    const cleanError=conf==='sure'&&!isGood;
    /* czysty błąd: szybciej wraca w SRS + wyjaśnienie granicy */
    if(cleanError){
      const a=adhd();
      const rec=a.cleanErrors[item.id]||(a.cleanErrors[item.id]={n:0,lastAt:0});
      rec.n++;rec.lastAt=Date.now();rec.chosen=idx;
      a.totals.cleanErrors++;
      const st=state.stats[item.id];
      if(st){st.due=Date.now();st.srsLevel=Math.min(+st.srsLevel||0,1)}
      saveAdhd();
    }
    if(!session){showExplanationBox(item,idx,isGood);return}
    const s=session;
    s.log.push({id:item.id,chosen:idx,correct:item.correct,isGood:!!isGood,conf,sec:elapsed||null,dept:deptOf(item)});
    s.conf[conf].n++;if(isGood)s.conf[conf].ok++;
    const cal=calibrationPoints(conf,isGood);
    s.calibrationPoints+=cal;s.calibrationMax+=5;
    if(isGood){
      s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);s.wrongStreak=0;
      s.points+=10*multiplier()+cal;
      if(s.kind==='boss'&&!s.bossDefeated){
        const dmg=s.streak>=3?2:1;
        s.bossHp-=dmg;
        if(s.bossHp<=0){s.bossHp=0;s.bossDefeated=true;adhd().totals.bossesDefeated++;toast('🏆 Boss działu pokonany!')}
      }
      if(s.kind==='repair'&&(item.id in s.repairDefeats)){
        s.repairDefeats[item.id]++;
        if(s.repairDefeats[item.id]>=2){
          if(!s.repairedIds.has(item.id)){s.repairedIds.add(item.id);adhd().totals.repaired++}
          toast('🩹 Pytanie '+item.id+' naprawione (2× dobrze).');
        }else{
          insertRepair(item);
          toast('🩹 Jeszcze raz za 3 pytania — drugie pokonanie zamyka naprawę.');
        }
      }
    }else{
      s.streak=0;s.wrongStreak++;s.maxWrongStreak=Math.max(s.maxWrongStreak,s.wrongStreak);
      s.points+=cal;
      if(cleanError)s.cleanErrors.push({id:item.id,chosen:idx,correct:item.correct});
      if(s.kind==='repair'){
        if(!(item.id in s.repairDefeats))s.repairDefeats[item.id]=0;
        if(insertRepair(item))toast('🩹 To pytanie wróci po 3 innych — pokonaj je 2 razy.');
      }
    }
    const a=adhd();
    a.totals.points+=isGood?10*multiplier()+cal:cal;
    a.totals.calibrationPoints+=cal;a.totals.answers++;
    saveAdhd();
    feedbackFx(isGood);
    showExplanationBox(item,idx,isGood);
    if(cleanError){
      const box=document.getElementById('adhdExplain');
      if(box)box.insertAdjacentHTML('afterbegin','<div class="adhd-clean-error">🎯 <b>Czysty błąd</b> (pewny + źle) — najcenniejszy rodzaj błędu. Wraca w SRS szybciej, z wyjaśnieniem granicy poniżej.</div>');
    }
    updateHud();
    /* twardy stop po 3 błędach z rzędu */
    if(s.wrongStreak>=3){
      s.wrongStreak=0;
      setTimeout(showHardStop,450);
    }
  });
}
/* czyste błędy podbijają wagę w doborze pytań */
const _smartWeight=window.smartWeight;
if(typeof _smartWeight==='function'){
  window.smartWeight=function(q){
    let w=_smartWeight(q);
    try{
      const rec=adhd().cleanErrors[q.id];
      if(rec&&rec.n)w+=60+Math.min(60,rec.n*15);
    }catch(e){}
    return w;
  };
}

/* ---------- twardy stop ---------- */
function ensureHardStop(){
  if(document.getElementById('adhdStop'))return;
  const el=document.createElement('div');
  el.id='adhdStop';el.className='brake-overlay hidden';
  el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
  el.innerHTML='<div class="brake-card card"><div id="adhdStopBody"></div></div>';
  document.body.appendChild(el);
}
function hideHardStop(){
  if(breakHandle){clearInterval(breakHandle);breakHandle=null}
  document.getElementById('adhdStop')?.classList.add('hidden');
}
function showHardStop(){
  ensureHardStop();
  document.getElementById('brakeOverlay')?.classList.add('hidden');
  const body=document.getElementById('adhdStopBody');
  const recent=session?session.log.slice(-3):[];
  body.innerHTML=`
    <h1>⏸️ Twardy stop — 3 błędy z rzędu</h1>
    <p>To sygnał zmęczenia, nie wyrok. Sesja jest zapisana, nic nie tracisz. Wstań, napij się wody, poruszaj się chwilę.</p>
    ${recent.map(x=>{
      const q=QUESTIONS.find(z=>z.id===x.id);if(!q)return'';
      const {sentence}=oneSentenceExplanation(q,x.chosen);
      return `<div class="brake-wrong"><b>Pytanie ${q.id}: ${esc(clean(q.q))}</b>
        <div class="goodText">Poprawna: ${esc(correctText(q))}</div><p>💡 ${esc(sentence)}</p></div>`;
    }).join('')}
    <label class="adhd-stop-check"><input type="checkbox" id="adhdStopDone" onchange="adhdStopCheck()"> Wypiłem wodę / ruszyłem się / odetchnąłem</label>
    <div class="row brake-actions">
      <button onclick="adhdStartBreak()">🌿 Przerwa 2 minuty</button>
      <button id="adhdStopContinue" class="secondary" disabled onclick="adhdStopContinue()">Ćwiczę dalej świadomie</button>
      <button class="secondary" onclick="adhdStopFinish()">Zakończ sesję bez kary</button>
    </div>`;
  document.getElementById('adhdStop').classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
window.adhdStopCheck=function(){
  const done=document.getElementById('adhdStopDone')?.checked;
  const btn=document.getElementById('adhdStopContinue');
  if(btn)btn.disabled=!done;
};
window.adhdStopContinue=function(){hideHardStop();document.getElementById('next')?.focus()};
window.adhdStopFinish=function(){hideHardStop();finish(false,true)};
window.adhdStartBreak=function(){
  ensureHardStop();
  const body=document.getElementById('adhdStopBody');
  breakLeft=120;
  const render=()=>{
    const m=Math.floor(breakLeft/60),s=breakLeft%60;
    body.innerHTML=`<h1>🌿 Przerwa</h1><div class="brake-timer">${m}:${String(s).padStart(2,'0')}</div>
      <p>Odłóż telefon, woda, ruch, okno. Pytania poczekają.</p>
      <label class="adhd-stop-check"><input type="checkbox" id="adhdStopDone" onchange="adhdStopCheck()"> Wypiłem wodę / ruszyłem się / odetchnąłem</label>
      <div class="row brake-actions">
        <button id="adhdStopContinue" class="secondary" disabled onclick="adhdStopContinue()">Wróć do nauki</button>
        <button class="secondary" onclick="adhdStopFinish()">Zakończ sesję bez kary</button>
      </div>`;
  };
  render();
  if(breakHandle)clearInterval(breakHandle);
  breakHandle=setInterval(()=>{
    breakLeft--;
    if(breakLeft>0){render();return}
    clearInterval(breakHandle);breakHandle=null;
    try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}
    body.innerHTML=`<h1>✅ Przerwa skończona</h1><p>Wracamy na świeżo, czy kończymy na dziś? Obie opcje są dobre.</p>
      <div class="row brake-actions">
        <button onclick="adhdStopContinue()">Ćwiczę dalej</button>
        <button class="secondary" onclick="adhdStopFinish()">Zakończ sesję bez kary</button>
      </div>`;
  },1000);
};

/* ---------- głos: czytanie i odpowiadanie ---------- */
window.adhdSpeak=function(auto){
  const item=pool&&pool[current];
  const status=document.getElementById('adhdVoiceStatus');
  if(!item)return;
  if(!('speechSynthesis' in window)){
    if(status)status.textContent='Brak syntezy mowy w tej przeglądarce — klikaj odpowiedzi.';
    return;
  }
  try{
    speechSynthesis.cancel();
    const text=clean(item.q)+'. '+item.a.map((a,i)=>String.fromCharCode(65+i)+': '+clean(a)).join('. ');
    const u=new SpeechSynthesisUtterance(text);
    u.lang='pl-PL';u.rate=1;
    speechSynthesis.speak(u);
    if(status&&!auto)status.textContent='🔊 Czytam pytanie i odpowiedzi…';
  }catch(e){if(status)status.textContent='Nie udało się odczytać — klikaj odpowiedzi.'}
};
function parseVoiceAnswer(text,item){
  const t=String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
  const letters={a:0,b:1,c:2,d:3};
  const m=t.match(/\b([abcd])\b/);
  if(m)return letters[m[1]];
  const words={pierwsza:0,pierwsze:0,jeden:0,druga:1,drugie:1,dwa:1,trzecia:2,trzecie:2,trzy:2,czwarta:3,czwarte:3,cztery:3};
  for(const [w,i] of Object.entries(words))if(new RegExp('\\b'+w+'\\b').test(t))return i;
  if(item){
    let best=-1,bestScore=0;
    item.a.forEach((a,i)=>{
      const wordsA=clean(a).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').split(/\W+/).filter(w=>w.length>3);
      const score=wordsA.filter(w=>t.includes(w)).length;
      if(score>bestScore){bestScore=score;best=i}
    });
    if(bestScore>=2)return best;
  }
  return -1;
}
window.adhdListen=function(){
  const status=document.getElementById('adhdVoiceStatus');
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){
    if(status)status.textContent='Rozpoznawanie mowy niedostępne w tej przeglądarce (na Androidzie działa zwykle w Chrome) — klikaj odpowiedzi.';
    toast('🎤 Brak rozpoznawania mowy — fallback: klikaj odpowiedzi.');
    return;
  }
  if(answered){if(status)status.textContent='Już odpowiedziane — kliknij Następne.';return}
  try{
    recognition=new SR();
    recognition.lang='pl-PL';recognition.interimResults=false;recognition.maxAlternatives=3;
    if(status)status.textContent='🎤 Słucham… powiedz A, B, C albo D.';
    recognition.onresult=e=>{
      const alts=[...e.results[0]].map(r=>r.transcript);
      const item=pool[current];
      for(const alt of alts){
        const idx=parseVoiceAnswer(alt,item);
        if(idx>=0&&item&&idx<item.a.length){
          if(/pewn/.test(alt.toLowerCase())){pendingConf='sure';if(typeof superConfidence==='function')superConfidence('sure')}
          if(status)status.textContent='🎤 Usłyszałem: „'+alt+'” → odpowiedź '+String.fromCharCode(65+idx);
          choose(idx);return;
        }
      }
      if(status)status.textContent='🎤 Nie rozpoznałem odpowiedzi („'+(alts[0]||'')+'”) — powiedz literę albo kliknij.';
    };
    recognition.onerror=e=>{
      if(status)status.textContent='🎤 Błąd mikrofonu ('+(e.error||'nieznany')+') — sprawdź zgodę na mikrofon albo klikaj.';
    };
    recognition.start();
  }catch(e){if(status)status.textContent='🎤 Nie udało się uruchomić mikrofonu — klikaj odpowiedzi.'}
};

/* ---------- raport po sesji + pomiar skuteczności ---------- */
function deptProgressRows(){
  if(!session)return'';
  const after=deptSnapshot();
  const touched=[...new Set(session.log.map(x=>x.dept))];
  return touched.map(name=>{
    const b=session.deptBefore[name]||{pct:null,seen:0,total:0};
    const a=after[name]||{pct:null,seen:0,total:0};
    const delta=(a.pct!==null&&b.pct!==null)?(a.pct-b.pct):null;
    return `<div class="super-bar-row"><span>${esc(name)}</span>
      <div class="progress"><div class="bar" style="width:${a.pct||0}%"></div></div>
      <b>${a.pct===null?'—':a.pct+'%'}${delta!==null&&delta!==0?' ('+(delta>0?'▲ +':'▼ ')+delta+' pkt)':''} • ${a.seen}/${a.total}</b></div>`;
  }).join('');
}
function calibrationSummary(s){
  const rows=['sure','unsure','guess'].map(k=>{
    const c=s.conf[k];if(!c.n)return'';
    const label={sure:'😎 Pewny',unsure:'🤔 Waham się',guess:'🎲 Strzał'}[k];
    return `${label}: ${c.ok}/${c.n} (${pct(c.ok,c.n)}%)`;
  }).filter(Boolean);
  return rows.join(' • ');
}
function measurementHTML(){
  const a=adhd();
  const post=a.sessions.slice(0,5);
  const pre=(state.history||[]).filter(h=>h.mode!=='simulator').slice(post.length,post.length+5);
  if(!post.length)return'<p class="small">📐 Pomiar skuteczności: pierwsza sesja ADHD ustawi punkt odniesienia. Porównam wynik, błędy z rzędu, dokończenie, czas i kalibrację z sesjami sprzed przebudowy — bez deklaracji, dopóki nie będzie danych.</p>';
  const avg=(list,f)=>list.length?Math.round(list.reduce((x,y)=>x+f(y),0)/list.length*10)/10:null;
  const postPct=avg(post,s=>s.pct),prePct=avg(pre,h=>h.pct);
  const postWrong=avg(post,s=>s.maxWrongStreak);
  const postDone=pct(post.filter(s=>s.completed).length,post.length);
  const postCal=avg(post,s=>s.calibrationPct);
  return `<p class="small">📐 <b>Pomiar skuteczności</b> (ostatnie ${post.length} sesji ADHD${pre.length?` vs ${pre.length} sprzed przebudowy`:''}):
    wynik ${postPct}%${prePct!==null?` (przed: ${prePct}%)`:''} • maks. błędów z rzędu śr. ${postWrong} •
    dokończone ${postDone}% • kalibracja pewności ${postCal}%.
    ${post.length<3?'Za mało sesji na werdykt — zbieramy dane.':'To dane z Twoich sesji, nie obietnica — patrz trend, nie jedną sesję.'}</p>`;
}
function sessionReportText(s,answeredCount,completed,durationSec){
  const wrong=s.log.filter(x=>!x.isGood);
  const lines=[
    '🧾 Raport ADHD '+ADHD_VERSION+' — '+MODES[s.kind].name+' ('+MACHINE_META[activeMachine].name+')',
    'Wynik: '+correct+'/'+answeredCount+' ('+pct(correct,answeredCount)+'%) • punkty: '+s.points+' • czas: '+Math.floor(durationSec/60)+' min '+(durationSec%60)+' s • '+(completed?'ukończona':'przerwana bez kary'),
    'Seria: najlepsza '+s.bestStreak+' • maks. błędów z rzędu '+s.maxWrongStreak+(s.timeouts?' • timeouty '+s.timeouts:''),
    'Kalibracja pewności: '+(calibrationSummary(s)||'brak oznaczeń pewności')+' • punkty kalibracji '+s.calibrationPoints+'/'+s.calibrationMax,
  ];
  if(s.kind==='boss')lines.push('Boss działu '+(s.bossDept||'')+': '+(s.bossDefeated?'POKONANY 🏆':'HP zostało '+Math.max(0,s.bossHp)+'/'+s.bossMax));
  if(s.kind==='repair')lines.push('Naprawione pytania (2× dobrze): '+[...s.repairedIds].join(', ')||'brak');
  if(s.cleanErrors.length){
    lines.push('🎯 Czyste błędy (pewny + źle):');
    s.cleanErrors.forEach(x=>{
      const q=QUESTIONS.find(z=>z.id===x.id);
      lines.push('- Pytanie '+x.id+' ('+(q?deptOf(q):'')+'): wybrałem '+String.fromCharCode(65+x.chosen)+', poprawna '+String.fromCharCode(65+x.correct)+(q?' — '+correctText(q):''));
    });
  }
  if(wrong.length){
    lines.push('Błędy: '+wrong.map(x=>'pyt. '+x.id+' ['+x.dept+', pewność: '+x.conf+']').join('; '));
  }
  const byDept={};
  s.log.forEach(x=>{byDept[x.dept]=byDept[x.dept]||{n:0,ok:0};byDept[x.dept].n++;if(x.isGood)byDept[x.dept].ok++});
  lines.push('Działy: '+Object.entries(byDept).map(([d,v])=>d+' '+v.ok+'/'+v.n).join(' • '));
  lines.push('Co dalej: '+(s.cleanErrors.length?'najpierw czyste błędy w SRS, potem porcja SRS.':wrong.length?'naprawa błędów, potem porcja SRS.':'czysto — boss kolejnego działu albo symulator.'));
  return lines.join('\n');
}
const _finish=window.finish;
window.finish=function(completed=false,skipConfirm=false){
  const s=session;
  stopTimer();hideHardStop();
  _finish(completed,skipConfirm);
  const result=document.getElementById('result');
  if(!s||s.finished||!result||result.classList.contains('hidden')||!answersLog.length){session=null;updateHud();return}
  s.finished=true;
  const answeredCount=answersLog.length;
  const durationSec=Math.max(1,Math.round((Date.now()-s.startedAt)/1000));
  const deptStats={};
  s.log.forEach(x=>{deptStats[x.dept]=deptStats[x.dept]||{n:0,ok:0};deptStats[x.dept].n++;if(x.isGood)deptStats[x.dept].ok++});
  const record={
    at:new Date().toISOString(),kind:s.kind,machine:activeMachine,
    machineName:MACHINE_META[activeMachine].name,answered:answeredCount,correct,
    pct:pct(correct,answeredCount),maxWrongStreak:s.maxWrongStreak,bestStreak:s.bestStreak,
    completed:!!completed,durationSec,points:s.points,timeouts:s.timeouts,
    calibrationPoints:s.calibrationPoints,calibrationMax:s.calibrationMax,
    calibrationPct:pct(s.calibrationPoints,s.calibrationMax),
    conf:JSON.parse(JSON.stringify(s.conf)),deptStats,
    cleanErrors:s.cleanErrors.length,
    cleanErrorDetails:s.cleanErrors.map(x=>({id:x.id,chosen:x.chosen,correct:x.correct})),
    version:ADHD_VERSION
  };
  const a=adhd();
  a.sessions.unshift(record);a.sessions=a.sessions.slice(0,60);saveAdhd();
  const report=sessionReportText(s,answeredCount,completed,durationSec);
  window.__adhdLastReport=report;
  document.getElementById('adhdSessionReport')?.remove();
  const el=document.createElement('div');
  el.id='adhdSessionReport';el.className='session-kind-summary adhd-report';
  el.innerHTML=`
    <b>${MODES[s.kind].icon} Raport ADHD — ${MODES[s.kind].name}: ${correct}/${answeredCount} (${record.pct}%)</b>
    <p class="small">⭐ ${s.points} pkt • 🔥 najlepsza seria ${s.bestStreak} • maks. błędów z rzędu ${s.maxWrongStreak} • ⏱️ ${Math.floor(durationSec/60)} min ${durationSec%60} s${s.timeouts?' • timeouty '+s.timeouts:''}</p>
    <p class="small"><b>Kalibracja pewności:</b> ${esc(calibrationSummary(s)||'brak oznaczeń — następnym razem zaznacz Pewny / Waham się / Strzał przed odpowiedzią')} • punkty ${s.calibrationPoints}/${s.calibrationMax}</p>
    ${s.kind==='boss'?`<p class="small">👹 Boss działu ${esc(s.bossDept||'')}: ${s.bossDefeated?'<b>POKONANY 🏆</b>':'HP zostało '+Math.max(0,s.bossHp)+'/'+s.bossMax}</p>`:''}
    ${s.kind==='repair'?`<p class="small">🩹 Naprawione (2× dobrze): ${s.repairedIds.size}${s.repairedIds.size?' — pytania '+[...s.repairedIds].join(', '):''}</p>`:''}
    ${s.cleanErrors.length?`<p class="small">🎯 <b>Czyste błędy:</b> ${s.cleanErrors.map(x=>'pyt. '+x.id).join(', ')} — wracają w SRS szybciej.</p>`:''}
    <div class="adhd-dept-progress"><b>📈 Postęp działów po sesji</b>${deptProgressRows()}</div>
    ${measurementHTML()}
    <div class="row">
      <button onclick="adhdCopyReport()">📋 Kopiuj raport dla Muse</button>
      <button class="secondary" onclick="showAdhdPanel()">🧾 Zbiorowy raport</button>
      <button class="secondary" onclick="adhdStart('${s.kind}')">▶ Jeszcze raz: ${MODES[s.kind].name}</button>
      <button class="secondary" onclick="showAdhdPanel()">⚡ Panel ADHD</button>
      <button class="secondary" onclick="backToMenu()">Koniec na dziś</button>
    </div>`;
  result.insertBefore(el,document.getElementById('reviewBox'));
  session=null;updateHud();
};
window.adhdCopyReport=function(){
  const text=window.__adhdLastReport||'Brak raportu sesji ADHD.';
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast('📋 Raport dla Muse skopiowany'));
  else prompt('Skopiuj raport dla Muse:',text);
};


/* ---------- zbiorowy raport dla Muse ---------- */
const AGGREGATE_RANGES={
  '7d':{label:'ostatnie 7 dni'},
  '5':{label:'ostatnie 5 sesji'},
  '10':{label:'ostatnie 10 sesji'},
  '20':{label:'ostatnie 20 sesji'}
};
function aggregateRange(){
  const r=adhd().prefs.aggregateRange;
  return AGGREGATE_RANGES[r]?r:'7d';
}
function allAdhdSessions(){
  const out=[];
  Object.entries(MACHINE_META).forEach(([machine,meta])=>{
    let st=null;
    if(machine===activeMachine)st=state;
    else{try{st=JSON.parse(localStorage.getItem(meta.key)||'null')}catch(e){st=null}}
    const sessions=st&&st.adhd&&Array.isArray(st.adhd.sessions)?st.adhd.sessions:[];
    sessions.forEach(rec=>{
      if(!rec||typeof rec!=='object')return;
      const at=Date.parse(rec.at);
      if(!Number.isFinite(at))return;
      out.push(Object.assign({},rec,{_at:at,machine:rec.machine||machine,machineName:rec.machineName||meta.name}));
    });
  });
  return out.sort((a,b)=>b._at-a._at);
}
function aggregateSelect(range,now=Date.now()){
  const all=allAdhdSessions();
  if(range==='7d'){
    const day=24*60*60*1000;
    return {
      current:all.filter(s=>s._at>now-7*day&&s._at<=now),
      previous:all.filter(s=>s._at>now-14*day&&s._at<=now-7*day),
      previousLabel:'poprzednie 7 dni'
    };
  }
  const n=Math.max(1,+range||5);
  return {current:all.slice(0,n),previous:all.slice(n,n*2),previousLabel:'poprzednie '+n+' sesji'};
}
function aggregateSummary(list){
  const sum=f=>list.reduce((x,s)=>x+(+f(s)||0),0);
  const answered=sum(s=>s.answered),correct=sum(s=>s.correct);
  const modules={},depts={},conf={sure:{n:0,ok:0},unsure:{n:0,ok:0},guess:{n:0,ok:0},none:{n:0,ok:0}};
  let calibrationPoints=0,calibrationMax=0,legacySessions=0,cleanErrors=0;
  list.forEach(s=>{
    const m=s.machineName||s.machine||'nieznany moduł';
    modules[m]=modules[m]||{sessions:0,answered:0,correct:0};
    modules[m].sessions++;modules[m].answered+=+s.answered||0;modules[m].correct+=+s.correct||0;
    cleanErrors+=Array.isArray(s.cleanErrorDetails)?s.cleanErrorDetails.length:(+s.cleanErrors||0);
    if(s.deptStats&&typeof s.deptStats==='object'){
      Object.entries(s.deptStats).forEach(([d,v])=>{
        depts[d]=depts[d]||{n:0,ok:0};depts[d].n+=+v.n||0;depts[d].ok+=+v.ok||0;
      });
    }else legacySessions++;
    if(s.conf&&typeof s.conf==='object'){
      Object.keys(conf).forEach(k=>{if(s.conf[k]){conf[k].n+=+s.conf[k].n||0;conf[k].ok+=+s.conf[k].ok||0}});
    }
    if(Number.isFinite(+s.calibrationMax)&&+s.calibrationMax>0){
      calibrationMax+=+s.calibrationMax;calibrationPoints+=+s.calibrationPoints||0;
    }else if((+s.answered||0)>0&&Number.isFinite(+s.calibrationPct)){
      const max=(+s.answered)*5;calibrationMax+=max;calibrationPoints+=Math.round((+s.calibrationPct)/100*max);
    }
  });
  return {
    sessions:list.length,answered,correct,pct:pct(correct,answered),modules,depts,conf,
    calibrationPoints,calibrationMax,calibrationPct:pct(calibrationPoints,calibrationMax),
    cleanErrors,legacySessions,
    bestStreak:list.reduce((x,s)=>Math.max(x,+s.bestStreak||0),0),
    maxWrongStreak:list.reduce((x,s)=>Math.max(x,+s.maxWrongStreak||0),0),
    avgMaxWrongStreak:list.length?Math.round(sum(s=>s.maxWrongStreak)/list.length*10)/10:0,
    timeouts:sum(s=>s.timeouts),completed:list.filter(s=>s.completed).length,
    interrupted:list.filter(s=>!s.completed).length,durationSec:sum(s=>s.durationSec),
    points:sum(s=>s.points)
  };
}
function aggregateRecommendation(cur){
  if(!cur.sessions)return 'zrób jedną krótką Błyskawicę 10 pytań z zaznaczaniem pewności, potem wyślij Muse ten raport.';
  const weak=Object.entries(cur.depts).filter(([,v])=>v.n>=5).sort((a,b)=>pct(a[1].ok,a[1].n)-pct(b[1].ok,b[1].n))[0];
  if(cur.cleanErrors>=3)return 'zacznij od naprawy czystych błędów w SRS, potem jedna Błyskawica 10 pytań.';
  if(weak&&pct(weak[1].ok,weak[1].n)<70)return 'następna sesja: Boss działu „'+weak[0]+'” albo naprawa błędów z tego działu.';
  if(cur.timeouts>=Math.max(3,cur.answered*0.15))return 'wydłuż timer Błyskawicy o jeden stopień i zrób 10 pytań z zaznaczaniem pewności.';
  if(cur.conf.none.n>cur.answered*0.5)return 'następna Błyskawica 10 pytań z obowiązkowym zaznaczaniem Pewny / Waham się / Strzał.';
  if(cur.interrupted>cur.completed)return 'następna sesja krótsza: Błyskawica 10 pytań, stop przy pierwszym wkurwie, bez kary.';
  return 'utrzymaj rytm: jedna Błyskawica 10 pytań albo Boss najsłabszego działu.';
}
function aggregateReportText(range=aggregateRange(),now=Date.now()){
  const sel=aggregateSelect(range,now),cur=aggregateSummary(sel.current),prev=aggregateSummary(sel.previous);
  const fmtDate=t=>new Date(t).toLocaleDateString('pl-PL');
  const dates=sel.current.length?fmtDate(Math.min(...sel.current.map(s=>s._at)))+' – '+fmtDate(Math.max(...sel.current.map(s=>s._at))):'brak sesji';
  const duration=Math.floor(cur.durationSec/60)+' min '+(cur.durationSec%60)+' s';
  const lines=[
    '🧾 Zbiorowy raport ADHD '+ADHD_VERSION+' dla Muse — '+AGGREGATE_RANGES[range].label,
    'Zakres dat: '+dates+' • sesji: '+cur.sessions+' • pytań: '+cur.answered+' • czas sesji łącznie: '+duration,
    'Skuteczność ogólna: '+cur.correct+'/'+cur.answered+' ('+cur.pct+'%) • punkty: '+cur.points,
    'Moduły: '+(Object.entries(cur.modules).map(([m,v])=>m+' — '+v.sessions+' '+(typeof plural761==='function'?plural761(v.sessions,'sesja','sesje','sesji'):'sesji')+', '+v.correct+'/'+v.answered+' ('+pct(v.correct,v.answered)+'%)').join(' • ')||'brak'),
    'Działy: '+(Object.entries(cur.depts).sort((a,b)=>pct(a[1].ok,a[1].n)-pct(b[1].ok,b[1].n)).map(([d,v])=>d+' '+v.ok+'/'+v.n+' ('+pct(v.ok,v.n)+'%)').join(' • ')||'brak szczegółów działów w zapisanych sesjach'),
    '🎯 Czyste błędy: '+cur.cleanErrors,
    'Kalibracja pewności: '+(calibrationSummary({conf:cur.conf})||'brak oznaczeń pewności')+' • punkty kalibracji '+cur.calibrationPoints+'/'+cur.calibrationMax+' ('+cur.calibrationPct+'%)',
    'Serie: najlepsza '+cur.bestStreak+' • maks. błędów z rzędu '+cur.maxWrongStreak+' (śr. maks. '+cur.avgMaxWrongStreak+') • timeouty '+cur.timeouts,
    'Ukończenia: '+cur.completed+' ukończonych • '+cur.interrupted+' przerwanych bez kary'
  ];
  if(prev.sessions){
    const delta=cur.pct-prev.pct;
    lines.push('Trend vs '+sel.previousLabel+': skuteczność '+prev.pct+'% → '+cur.pct+'% ('+(delta>0?'▲ +':delta<0?'▼ ':'')+delta+' pkt proc.) • ukończenia '+prev.completed+'/'+prev.sessions+' → '+cur.completed+'/'+cur.sessions+' • kalibracja '+prev.calibrationPct+'% → '+cur.calibrationPct+'%');
  }else lines.push('Trend: brak sesji w poprzednim okresie do porównania.');
  if(cur.legacySessions)lines.push('Uwaga: '+cur.legacySessions+' starszych sesji nie ma szczegółów działów/pewności w zapisie; ich wynik ogólny jest wliczony.');
  lines.push('Rekomendacja następnej sesji: '+aggregateRecommendation(cur));
  return lines.join('\n');
}
function aggregateReportHTML(){
  const range=aggregateRange();
  const text=aggregateReportText(range);
  return `<h2 style="margin-top:16px">🧾 Zbiorowy raport dla Muse</h2>
    <p class="small">Jeden raport z kilku sesji i wszystkich modułów, gotowy do wklejenia Muse na czacie. Pojedynczy raport sesji i tradycyjne pobieranie raportu zostają bez zmian.</p>
    <div class="row adhd-aggregate-ranges" role="group" aria-label="Zakres zbiorowego raportu">
      ${Object.entries(AGGREGATE_RANGES).map(([key,v])=>`<button type="button" class="${range===key?'':'secondary'}" onclick="adhdSetAggregateRange('${key}')" aria-pressed="${range===key}">${v.label}</button>`).join('')}
    </div>
    <textarea id="adhdAggregateReport" class="adhd-aggregate-report" readonly rows="10" aria-label="Zbiorowy raport dla Muse">${esc(text)}</textarea>
    <div class="row"><button type="button" onclick="adhdCopyAggregateReport()">📋 Kopiuj zbiorowy raport dla Muse</button></div>`;
}
window.adhdSetAggregateRange=function(range){
  if(!AGGREGATE_RANGES[range])return;
  adhd().prefs.aggregateRange=range;saveAdhd();renderAdhdPanel();
};
window.adhdCopyAggregateReport=function(){
  const el=document.getElementById('adhdAggregateReport');
  const text=el?el.value:aggregateReportText();
  const done=()=>toast('📋 Zbiorowy raport dla Muse skopiowany');
  if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(text).then(done).catch(()=>{
      if(el){el.focus();el.select();try{document.execCommand('copy');done();return}catch(e){}}
      prompt('Skopiuj zbiorowy raport dla Muse:',text);
    });
  }else if(el){
    el.focus();el.select();
    try{document.execCommand('copy');done()}catch(e){prompt('Skopiuj zbiorowy raport dla Muse:',text)}
  }else prompt('Skopiuj zbiorowy raport dla Muse:',text);
};

/* ---------- panel ADHD ---------- */
function hideAdhdPanel(){document.getElementById('adhdPanel')?.classList.add('hidden')}
window.showAdhdPanel=function(){
  ensureAdhdUI();
  if(typeof hideMainPanels==='function')hideMainPanels();
  hideAdhdPanel();
  const panel=document.getElementById('adhdPanel');
  panel.classList.remove('hidden');
  renderAdhdPanel();
  window.scrollTo({top:0,behavior:'smooth'});
};
function renderAdhdPanel(){
  const panel=document.getElementById('adhdPanel');if(!panel||panel.classList.contains('hidden'))return;
  const a=adhd(),d=weakestDept(),hard=hardPoolList();
  const cleanCount=Object.keys(a.cleanErrors).length;
  const voiceOk=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  const ttsOk='speechSynthesis' in window;
  panel.innerHTML=`
    <div class="toolbar"><div><h1>⚡ ADHD ${ADHD_VERSION}</h1>
    <div class="small">${esc(MACHINE_META[activeMachine].name)} — krótkie, bodźcujące sesje. Pytania, postępy i SRS bez zmian; nowe dane tylko w state.adhd.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    <div class="row" style="margin-top:12px">
      <div class="stat"><span class="small">Punkty łącznie</span><b>${a.totals.points}</b></div>
      <div class="stat"><span class="small">Czyste błędy</span><b>${cleanCount} pytań</b></div>
      <div class="stat"><span class="small">Bossowie pokonani</span><b>${a.totals.bossesDefeated}</b></div>
      <div class="stat"><span class="small">Naprawione pytania</span><b>${a.totals.repaired}</b></div>
    </div>
    <div class="adhd-mode-grid">
      ${Object.entries(MODES).map(([kind,m])=>`
        <button class="adhd-mode-btn" onclick="adhdStart('${kind}')">
          <b>${m.icon} ${m.name}</b><small>${m.desc}</small>
          ${kind==='boss'&&d?`<small>🎯 Cel: ${esc(d.name)} (${d.pct===null?'—':d.pct+'%'})</small>`:''}
          ${kind==='hard'?`<small>🧗 W puli teraz: ${hard.length} pytań</small>`:''}
        </button>`).join('')}
    </div>
    <h2 style="margin-top:16px">Ustawienia bodźców</h2>
    <div class="row">
      <button class="secondary" onclick="adhdTogglePref('sound')">${a.prefs.sound?'🔔 Dźwięk: WŁ':'🔕 Dźwięk: WYŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('vibrate')">${a.prefs.vibrate?'📳 Wibracja: WŁ':'📴 Wibracja: WYŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('voiceAuto')">${a.prefs.voiceAuto?'🔊 Auto-czytanie: WŁ':'🔇 Auto-czytanie: WYŁ'}</button>
      <label class="small">Timer błyskawicy:
        <select onchange="adhdSetSeconds(this.value)">
          ${[10,15,20,30,45].map(s=>`<option value="${s}"${+a.prefs.seconds===s?' selected':''}>${s} s/pytanie</option>`).join('')}
        </select></label>
    </div>
    <p class="small" style="margin-top:10px">🎤 Głos: czytanie pytań ${ttsOk?'dostępne':'niedostępne w tej przeglądarce'} • odpowiadanie głosem ${voiceOk?'dostępne (powiedz A/B/C/D)':'niedostępne w tej przeglądarce — na Androidzie zwykle działa w Chrome; fallback to klikanie'}.</p>
    <p class="small">⏸️ Twardy stop: po 3 błędach z rzędu sesja ADHD zatrzymuje się na przerwę (woda, ruch) albo świadome kontynuowanie. Koniec sesji zawsze bez kary.</p>
    <p class="small">🎯 Pewność: zaznacz Pewny / Waham się / Strzał przed odpowiedzią. Punkty kalibracji nagradzają uczciwą pewność, a czysty błąd (pewny + źle) wraca w SRS szybciej.</p>
    ${aggregateReportHTML()}
    ${measurementHTML()}
    ${a.sessions.length?`<h2 style="margin-top:16px">Ostatnie sesje ADHD</h2>
      ${a.sessions.slice(0,5).map(s=>`<div class="history-item"><span>${new Date(s.at).toLocaleString('pl-PL')} • ${MODES[s.kind]?MODES[s.kind].name:s.kind} • ${s.answered} pytań • ${s.completed?'ukończona':'przerwana'}</span><b>${s.pct}%</b></div>`).join('')}`:''}`;
}
window.adhdSetSeconds=function(v){
  adhd().prefs.seconds=Math.max(5,Math.min(60,+v||20));saveAdhd();renderAdhdPanel();
};
function ensureAdhdUI(){
  adhd();ensureHud();ensureHardStop();
  const dash=document.getElementById('dashboard');
  if(dash&&!document.getElementById('adhdHomeBtn')){
    const btn=document.createElement('button');
    btn.id='adhdHomeBtn';btn.className='adhd-home-btn';btn.onclick=()=>showAdhdPanel();
    btn.innerHTML='⚡ ADHD 8.2<small>błyskawica • boss działu • naprawa błędów • trudne pytania • głos</small>';
    const cont=document.getElementById('homeContinueBtn');
    if(cont&&cont.parentNode===dash)dash.insertBefore(btn,cont.nextSibling);else dash.prepend(btn);
  }
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('adhdPanel')){
    const el=document.createElement('div');
    el.id='adhdPanel';el.className='card hidden adhd-panel';
    app.insertBefore(el,footer);
  }
}
const _hideMainPanels=window.hideMainPanels;
if(typeof _hideMainPanels==='function'){
  window.hideMainPanels=function(){_hideMainPanels();hideAdhdPanel()};
}
const _backToMenu=window.backToMenu;
if(typeof _backToMenu==='function'){
  window.backToMenu=function(){stopTimer();hideHardStop();session=null;updateHud();hideAdhdPanel();_backToMenu()};
}
window.addEventListener('DOMContentLoaded',()=>{setTimeout(ensureAdhdUI,0);setTimeout(ensureAdhdUI,700)});
window.ADHD_VERSION=ADHD_VERSION;
window.__adhdHardPool=hardPoolList;
window.__adhdParseVoice=parseVoiceAnswer;
window.__adhdAggregateReportText=aggregateReportText;
window.__adhdAllSessions=allAdhdSessions;
})();
