/* UDT Trainer 8.3.0 — przebudowa ADHD + wózki I/II WJO + zbiorowy raport + bliźniaki i miękki timer.
   Zasada jak poprzednie warstwy: nie zmienia pytań, kluczy odpowiedzi ani
   zapisanych postępów. Nowe dane żyją addytywnie w state.adhd (bieżący moduł).
   Sesje idą przez istniejące startNew()/choose(), więc odpowiedzi zapisują
   się do SRS i statystyk dokładnie tak samo jak w zwykłej nauce. */
(function(){
'use strict';
const ADHD_VERSION='8.3.0';
const MODES={
  blitz:{icon:'⚡',name:'Błyskawica',desc:'10 pytań, timer na pytanie, dźwięk i wibracja od razu.'},
  boss:{icon:'👹',name:'Boss działu',desc:'20 pytań z najsłabszego działu. Dobre odpowiedzi zbijają pasek życia bossa.'},
  repair:{icon:'🩹',name:'Naprawa błędów',desc:'Błędne pytanie wraca po 3 innych, aż pokonasz je 2 razy.'},
  hard:{icon:'🧗',name:'Trudne pytania',desc:'Osobna pula: czyste błędy, pijawki i najniższa skuteczność. Wyjaśnienie krok po kroku.'},
  twins:{icon:'👯',name:'Bliźniaki',desc:'5 par podobnych pytań. Szukasz słowa kotwicy, które zmienia odpowiedź.'}
};
let session=null;          // bieżąca sesja ADHD albo null
let pendingKind=null;      // tryb ustawiony przez starter przed startNew()
let pendingTwinPairs=null; // pary bliźniaków ustawione przez starter
let pendingConf=null;      // pewność bieżącego pytania (przechwycona z superConfidence)
let timerHandle=null,timerLeft=0,timerTotal=0,questionShownAt=0;
let timerPhase='idle',timerPaused=false,timerReadingLeft=0,timerOvertime=0,timerQuestionId=null;
let twinPairsCache={};
let breakHandle=null,breakLeft=0;
let recognition=null;

function adhd(){
  if(!state.adhd||typeof state.adhd!=='object')state.adhd={};
  const a=state.adhd;
  a.prefs=Object.assign({sound:true,vibrate:true,seconds:20,voiceAuto:false,aggregateRange:'7d',softTimer:true,readingTime:true},a.prefs||{});
  a.sessions=Array.isArray(a.sessions)?a.sessions:[];
  a.cleanErrors=a.cleanErrors&&typeof a.cleanErrors==='object'?a.cleanErrors:{};
  a.totals=Object.assign({points:0,calibrationPoints:0,answers:0,cleanErrors:0,bossesDefeated:0,repaired:0,timeouts:0,overtimeAnswers:0,twinPairs:0,twinPairsBoth:0},a.totals||{});
  a.timeoutsByQuestion=a.timeoutsByQuestion&&typeof a.timeoutsByQuestion==='object'?a.timeoutsByQuestion:{};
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
/* ---------- bliźniaki: pary podobnych pytań i słowo kotwica ---------- */
const TWIN_MANUAL={
  cranes:{'670-671':{
    anchors:{670:['przeciążenie'],671:['ostrzeżenie']},
    rule:'Przeciążenie = powyżej 100% udźwigu, czerwona kontrolka i ciągły sygnał; ostrzeżenie = 90–95%, żółta kontrolka i przerywany sygnał.',
    mnemonic:'Żółty ostrzega i pika, czerwony alarmuje i wyje.'
  }}
};
const TWIN_STOP=new Set(['i','oraz','a','w','we','na','do','z','ze','o','u','przy','dla','jest','sa','nie','to','sie','jak','jaki','jaka','jakie','ktory','ktora','ktore','czy','lub','albo','po','od','za','przez','pod','nad','przed','bez','tylko','rowniez','wskaz','okresl','przedstawiony','przedstawiona','przedstawione','rysunek','rysunku','diagram','diagramu','oparciu','podstawie','zgodnie','nastepujacych','ponizszych','odpowiedz','odpowiedzi','prawidlowa','prawidlowe','a','b','c','d']);
function twinNorm(x){
  return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9%]+/g,' ').trim();
}
function twinTokens(x){return twinNorm(x).split(/\s+/).filter(Boolean)}
function twinSet(x){return new Set(twinTokens(x))}
function twinJaccard(a,b){
  let inter=0;for(const x of a)if(b.has(x))inter++;
  return inter/(a.size+b.size-inter||1);
}
function twinOriginalTokens(x){
  const map=new Map();
  String(x||'').replace(/\s+/g,' ').split(/[^\p{L}\p{N}%]+/u).filter(Boolean).forEach(word=>{
    const key=twinNorm(word);
    if(key&&!map.has(key))map.set(key,word);
  });
  return map;
}
function twinDiffTokens(a,b){
  const A=twinOriginalTokens(a),B=twinOriginalTokens(b);
  return {
    a:[...A.entries()].filter(([key])=>!B.has(key)&&!TWIN_STOP.has(key)).map(([,word])=>word),
    b:[...B.entries()].filter(([key])=>!A.has(key)&&!TWIN_STOP.has(key)).map(([,word])=>word)
  };
}
function twinAnchorFor(pair,question){
  const manual=TWIN_MANUAL[activeMachine]?.[pair.key];
  if(manual?.anchors?.[question.id])return manual.anchors[question.id];
  const other=pair.a.id===question.id?pair.b:pair.a;
  let diff=twinDiffTokens(question.q,other.q);
  let mine=diff.a;
  if(!mine.length){
    diff=twinDiffTokens(correctText(question),correctText(other));
    mine=diff.a;
  }
  if(!mine.length){
    /* np. „odpowiedź a i c jest prawidłowa” — kotwicą jest sam komplet liter */
    mine=[...twinOriginalTokens(correctText(question)).entries()]
      .filter(([key])=>!['odpowiedz','jest','prawidlowa','prawidlowe','i'].includes(key))
      .map(([,word])=>word);
  }
  if(!mine.length){
    diff=twinDiffTokens(question.a.join(' '),other.a.join(' '));
    mine=diff.a;
  }
  const ranked=mine.sort((x,y)=>{
    const score=t=>(/\d/.test(t)?0:1)*10+Math.min(t.length,12)/100;
    return score(x)-score(y);
  });
  return ranked.slice(0,4);
}
function twinRule(pair){
  const manual=TWIN_MANUAL[activeMachine]?.[pair.key];
  if(manual)return manual.rule+(manual.mnemonic?' '+manual.mnemonic:'');
  const aa=twinAnchorFor(pair,pair.a).join(', ')||'treść A';
  const ab=twinAnchorFor(pair,pair.b).join(', ')||'treść B';
  return 'Kotwica A: „'+aa+'” prowadzi do odpowiedzi „'+correctText(pair.a)+'”, a kotwica B: „'+ab+'” do „'+correctText(pair.b)+'”.';
}
function detectTwinPairs(){
  const cacheKey=activeMachine+':'+QUESTIONS.length;
  if(twinPairsCache[cacheKey])return twinPairsCache[cacheKey];
  const prep=QUESTIONS.map(q=>({
    q,qs:twinSet(q.q),as:twinSet(q.a.join(' ')),
    nq:twinNorm(q.q),ct:twinNorm(correctText(q))
  }));
  const pairs=[];
  for(let i=0;i<prep.length;i++){
    for(let j=i+1;j<prep.length;j++){
      const A=prep[i],B=prep[j];
      if(A.ct===B.ct)continue;
      const exact=A.nq===B.nq;
      /* Identyczne polecenie z innym rysunkiem to nie bliźniak słowny:
         różnicą jest obraz, a nie kotwica w treści. */
      if(exact&&A.q.img&&B.q.img&&A.q.img!==B.q.img)continue;
      const qj=twinJaccard(A.qs,B.qs);
      if(!exact&&qj<0.68)continue;
      const aj=twinJaccard(A.as,B.as);
      if(!(exact||(qj>=0.82&&aj>=0.45)||(qj>=0.68&&aj>=0.75)))continue;
      const key=Math.min(A.q.id,B.q.id)+'-'+Math.max(A.q.id,B.q.id);
      pairs.push({a:A.q,b:B.q,key,qj,aj,exact,manual:!!TWIN_MANUAL[activeMachine]?.[key]});
    }
  }
  pairs.sort((x,y)=>(y.manual-x.manual)||(y.exact-x.exact)||y.qj-x.qj||y.aj-x.aj);
  twinPairsCache[cacheKey]=pairs;
  return pairs;
}
function twinPairScore(pair){
  const a=adhd();
  let score=pair.qj*100+pair.aj*40+(pair.exact?25:0)+(pair.manual?1000:0);
  [pair.a,pair.b].forEach(q=>{
    const s=statsOf(q),att=+s.attempts||0,wrong=+s.wrong||0;
    if(a.cleanErrors[q.id]?.n)score+=90;
    if(wrong)score+=Math.min(60,wrong*12);
    if(att&&(+s.correct||0)/att<0.7)score+=35;
    if(!att)score+=8;
    if(q.img)score-=6;
  });
  return score+Math.random()*18;
}
function chooseTwinPairs(count=5){
  const all=detectTwinPairs().slice().sort((x,y)=>twinPairScore(y)-twinPairScore(x));
  const chosen=[],used=new Set();
  for(const pair of all){
    if(chosen.length>=count)break;
    if(used.has(pair.a.id)||used.has(pair.b.id))continue;
    chosen.push(pair);used.add(pair.a.id);used.add(pair.b.id);
  }
  return chosen;
}
function currentTwinInfo(item){
  if(!session||session.kind!=='twins'||!item)return null;
  const pairIndex=session.twinPairs.findIndex(p=>p.a.id===item.id||p.b.id===item.id);
  if(pairIndex<0)return null;
  const pair=session.twinPairs[pairIndex];
  return {pair,pairIndex,side:pair.a.id===item.id?'A':'B',anchors:twinAnchorFor(pair,item)};
}
function highlightAnchors(root,anchors){
  if(!root||!anchors?.length)return;
  const wanted=new Set(anchors.map(twinNorm));
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(node=>{
    const parts=node.nodeValue.split(/(\s+)/);
    if(!parts.some(part=>wanted.has(twinNorm(part))))return;
    const frag=document.createDocumentFragment();
    parts.forEach(part=>{
      if(wanted.has(twinNorm(part))){
        const mark=document.createElement('mark');
        mark.className='twin-anchor';mark.textContent=part;frag.appendChild(mark);
      }else frag.appendChild(document.createTextNode(part));
    });
    node.parentNode.replaceChild(frag,node);
  });
}
function decorateTwinQuestion(item){
  document.getElementById('twinBanner')?.remove();
  const info=currentTwinInfo(item);
  if(!info)return;
  const q=document.getElementById('q');
  const banner=document.createElement('div');
  banner.id='twinBanner';banner.className='twin-banner';
  banner.innerHTML='<b>👯 Bliźniaki — para '+(info.pairIndex+1)+'/'+session.twinPairs.length+', pytanie '+info.side+'</b>'+
    '<span>Szukaj słowa kotwicy. Podświetlone słowa różnią to pytanie od bliźniaka.</span>';
  q?.insertAdjacentElement('beforebegin',banner);
  highlightAnchors(q,info.anchors);
  document.querySelectorAll('#answers .answer').forEach(btn=>highlightAnchors(btn,info.anchors));
}
function showTwinCompare(item){
  const info=currentTwinInfo(item);
  if(!info||info.side!=='B')return;
  document.getElementById('twinCompare')?.remove();
  const ra=session.twinResults[info.pair.a.id],rb=session.twinResults[info.pair.b.id];
  const both=ra?.isGood&&rb?.isGood;
  const box=document.createElement('div');
  box.id='twinCompare';box.className='twin-compare '+(both?'good':'warn');
  box.innerHTML='<b>👯 Rozróżnienie pary '+(info.pairIndex+1)+': '+(both?'oba dobrze ✅':'do przepracowania kotwica')+'</b>'+
    '<div>A, pyt. '+info.pair.a.id+': kotwica „'+esc(twinAnchorFor(info.pair,info.pair.a).join(', '))+'” → '+esc(correctText(info.pair.a))+' '+(ra?(ra.isGood?'✅':'❌'):'')+'</div>'+
    '<div>B, pyt. '+info.pair.b.id+': kotwica „'+esc(twinAnchorFor(info.pair,info.pair.b).join(', '))+'” → '+esc(correctText(info.pair.b))+' '+(rb?(rb.isGood?'✅':'❌'):'')+'</div>'+
    '<p>🎯 '+esc(twinRule(info.pair))+'</p>';
  const explain=document.getElementById('adhdExplain');
  const fb=document.getElementById('feedback');
  (explain||fb)?.insertAdjacentElement('afterend',box);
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
  if(kind==='twins'){
    pendingTwinPairs=chooseTwinPairs(5);
    return pendingTwinPairs.flatMap(pair=>[pair.a,pair.b]);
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
  if(kind!=='twins')pendingTwinPairs=null;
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
    twinPairs:kind==='twins'?(pendingTwinPairs||[]):[],twinResults:{},
    overtimeAnswers:0,timeoutLog:[],
    deptBefore:deptSnapshot(),finished:false
  };
}
const _startNew=window.startNew;
window.startNew=function(customPool){
  const kind=pendingKind;pendingKind=null;
  stopTimer();hideHardStop();
  if(kind)beginSession(kind);else session=null;
  pendingTwinPairs=null;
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
  if(session.kind==='twins'){
    const done=session.twinPairs.filter(pair=>session.twinResults[pair.a.id]&&session.twinResults[pair.b.id]);
    const both=done.filter(pair=>session.twinResults[pair.a.id].isGood&&session.twinResults[pair.b.id].isGood).length;
    extra=`<div class="adhd-sub">👯 Pary: ${done.length}/${session.twinPairs.length} • obie odpowiedzi dobrze: ${both} • szukaj słowa kotwicy</div>`;
  }
  hud.classList.remove('hidden');
  hud.innerHTML=`
    <div class="adhd-hud-row">
      <b>${m.icon} ${m.name}</b>
      <span>⭐ ${session.points} pkt</span>
      <span>🔥 seria ${session.streak} • mnożnik ×${multiplier()}</span>
      <span id="adhdTimer" class="adhd-timer">${session.kind==='blitz'?timerDisplayText():''}</span>
    </div>${extra}
    <div class="adhd-hud-row adhd-tools">
      <button type="button" class="secondary mini-btn" onclick="adhdSpeak()">🔊 Czytaj</button>
      <button type="button" class="secondary mini-btn" onclick="adhdListen()">🎤 Odpowiedz głosem</button>
      <button type="button" class="secondary mini-btn" onclick="adhdTogglePref('sound')">${adhd().prefs.sound?'🔔 Dźwięk: WŁ':'🔕 Dźwięk: WYŁ'}</button>
      <button type="button" class="secondary mini-btn" onclick="adhdTogglePref('vibrate')">${adhd().prefs.vibrate?'📳 Wibracja: WŁ':'📴 Wibracja: WYŁ'}</button>
      ${session.kind==='blitz'?`<button type="button" class="secondary mini-btn" onclick="adhdTogglePref('softTimer')">${adhd().prefs.softTimer?'🌿 Timer miękki: WŁ':'⏱️ Timer twardy'}</button>`:''}
      <span id="adhdVoiceStatus" class="small"></span>
    </div>`;
}
window.adhdTogglePref=function(key){
  const p=adhd().prefs;p[key]=!p[key];saveAdhd();updateHud();renderAdhdPanel();
};

/* ---------- timer błyskawicy: czytanie, diagramy, miękki/twardy ---------- */
function readingSecondsFor(item){
  if(!adhd().prefs.readingTime)return 0;
  const chars=clean(item.q).length+item.a.reduce((n,a)=>n+clean(a).length,0);
  let sec=Math.ceil(chars/55);
  if(item.img)sec=Math.max(sec,8);
  return Math.max(3,Math.min(15,sec));
}
function countdownSecondsFor(item){
  const base=Math.max(5,Math.min(60,+adhd().prefs.seconds||20));
  return item.img?Math.max(60,base):base;
}
function timerDisplayText(){
  if(!session||session.kind!=='blitz')return'';
  if(timerPaused)return'⏸️ Timer wstrzymany';
  if(timerPhase==='reading')return'📖 Czytanie: '+timerReadingLeft+' s';
  if(timerPhase==='countdown')return'⏱️ '+timerLeft+' s'+(pool[current]?.img?' (diagram min. 60 s)':'');
  if(timerPhase==='overtime')return'🌿 Po czasie +'+timerOvertime+' s — miękki timer, bez kary';
  return'';
}
function paintTimer(){
  const el=document.getElementById('adhdTimer');
  if(el){
    el.textContent=timerDisplayText();
    el.classList.toggle('adhd-timer-danger',timerPhase==='countdown'&&timerLeft<=5&&!timerPaused);
    el.classList.toggle('adhd-timer-soft',timerPhase==='overtime'||timerPhase==='reading');
  }
}
function stopTimer(){
  if(timerHandle){clearInterval(timerHandle);timerHandle=null}
  timerPhase='idle';timerPaused=false;timerOvertime=0;
}
function pauseTimer(){
  if(timerPhase==='idle'||timerPhase==='overtime')return false;
  timerPaused=true;paintTimer();return true;
}
function resumeTimer(){
  if(!timerPaused)return;
  timerPaused=false;paintTimer();
}
function startTimer(){
  stopTimer();
  if(!session||session.kind!=='blitz')return;
  const item=pool[current];if(!item)return;
  timerQuestionId=item.id;
  timerTotal=countdownSecondsFor(item);
  timerLeft=timerTotal;
  timerReadingLeft=readingSecondsFor(item);
  timerPhase=timerReadingLeft>0?'reading':'countdown';
  paintTimer();
  timerHandle=setInterval(()=>{
    if(timerPaused||answered||examSimulator)return;
    if(timerPhase==='reading'){
      timerReadingLeft--;
      if(timerReadingLeft<=0){timerPhase='countdown';timerLeft=timerTotal}
      paintTimer();return;
    }
    if(timerPhase==='countdown'){
      timerLeft--;
      if(timerLeft<=0){
        timerLeft=0;
        if(adhd().prefs.softTimer){
          timerPhase='overtime';timerOvertime=0;
          toast('🌿 Czas minął, ale timer jest miękki: pytanie zostaje, bez kary i bez punktów za szybkość.');
          feedbackFx(false);
        }else{
          paintTimer();onTimeout();return;
        }
      }
      paintTimer();return;
    }
    if(timerPhase==='overtime'){timerOvertime++;paintTimer()}
  },1000);
}
function onTimeout(){
  if(!session||answered||examSimulator)return;
  const item=pool[current];if(!item)return;
  stopTimer();
  answered=true;
  session.timeouts++;
  session.streak=0;
  session.timeoutLog.push({id:item.id,dept:deptOf(item),at:Date.now()});
  session.log.push({id:item.id,chosen:-1,correct:item.correct,isGood:false,timeout:true,conf:'none',sec:null,dept:deptOf(item)});
  answersLog.push({id:item.id,chosen:-1,correct:item.correct,isGood:false,timeout:true});
  const a=adhd();
  a.totals.timeouts++;
  const rec=a.timeoutsByQuestion[item.id]||(a.timeoutsByQuestion[item.id]={n:0,lastAt:0});
  rec.n++;rec.lastAt=Date.now();
  saveAdhd();
  const buttons=[...document.querySelectorAll('#answers .answer')];
  buttons.forEach(b=>b.disabled=true);
  buttons[item.correct]?.classList.add('good');
  const fb=document.getElementById('feedback');
  if(fb){
    fb.className='feedback bad';
    fb.textContent='⏱️ Timeout — nie liczy się jako błąd wiedzy ani do SRS. Poprawna: '+String.fromCharCode(65+item.correct)+'. '+correctText(item);
  }
  document.getElementById('next')?.classList.remove('hidden');
  const ok=document.getElementById('ok');if(ok)ok.textContent=correct;
  const pctEl=document.getElementById('pct');
  const knowledge=answersLog.filter(x=>!x.timeout).length;
  if(pctEl)pctEl.textContent=(knowledge?Math.round(correct/knowledge*100):0)+'%';
  showExplanationBox(item,-1,false);
  feedbackFx(false);
  updateHud();paintTimer();
  if(typeof saveSession==='function')saveSession();
}

/* ---------- zoom diagramu: pełny ekran, pauza timera ---------- */
let zoomScale=1,zoomX=0,zoomY=0,zoomPointers=new Map(),zoomPinchDist=0,zoomLastTap=0;
function applyZoom(){
  const img=document.getElementById('modalImg');
  if(img)img.style.transform='translate('+zoomX+'px,'+zoomY+'px) scale('+zoomScale+')';
  const label=document.getElementById('zoomLabel');
  if(label)label.textContent=Math.round(zoomScale*100)+'% • timer wstrzymany';
}
function resetZoom(){zoomScale=1;zoomX=0;zoomY=0;applyZoom()}
window.adhdZoomBy=function(factor){
  zoomScale=Math.max(1,Math.min(6,zoomScale*factor));
  if(zoomScale===1){zoomX=0;zoomY=0}
  applyZoom();
};
window.adhdZoomReset=function(){resetZoom()};
function ensureZoomUI(){
  const modal=document.getElementById('imageModal');
  const img=document.getElementById('modalImg');
  if(!modal||!img||modal.dataset.zoomReady)return;
  modal.dataset.zoomReady='1';
  modal.classList.add('zoom-modal');
  modal.onclick=e=>{if(e.target===modal)closeImage()};
  const closeBtn=modal.querySelector('button');
  if(closeBtn){closeBtn.className='secondary zoom-close';closeBtn.onclick=e=>{e.stopPropagation();closeImage()}}
  const controls=document.createElement('div');
  controls.className='zoom-controls';
  controls.innerHTML='<button type="button" class="secondary" onclick="adhdZoomBy(1/1.35)" aria-label="Pomniejsz">−</button>'+
    '<span id="zoomLabel">100% • timer wstrzymany</span>'+
    '<button type="button" class="secondary" onclick="adhdZoomBy(1.35)" aria-label="Powiększ">+</button>'+
    '<button type="button" class="secondary" onclick="adhdZoomReset()">Reset</button>';
  controls.addEventListener('click',e=>e.stopPropagation());
  modal.appendChild(controls);
  img.draggable=false;
  img.addEventListener('click',e=>{
    e.stopPropagation();
    const now=Date.now();
    if(now-zoomLastTap<350){zoomScale=zoomScale>1?1:2.4;if(zoomScale===1){zoomX=0;zoomY=0}applyZoom()}
    zoomLastTap=now;
  });
  img.addEventListener('wheel',e=>{
    e.preventDefault();
    window.adhdZoomBy(e.deltaY<0?1.15:1/1.15);
  },{passive:false});
  img.addEventListener('pointerdown',e=>{
    img.setPointerCapture?.(e.pointerId);
    zoomPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(zoomPointers.size===2){
      const pts=[...zoomPointers.values()];
      zoomPinchDist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
    }
  });
  img.addEventListener('pointermove',e=>{
    if(!zoomPointers.has(e.pointerId))return;
    const prev=zoomPointers.get(e.pointerId);
    zoomPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(zoomPointers.size===2){
      const pts=[...zoomPointers.values()];
      const dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
      if(zoomPinchDist>0)window.adhdZoomBy(dist/zoomPinchDist);
      zoomPinchDist=dist;
    }else if(zoomScale>1){
      zoomX+=e.clientX-prev.x;zoomY+=e.clientY-prev.y;applyZoom();
    }
  });
  const release=e=>{zoomPointers.delete(e.pointerId);if(zoomPointers.size<2)zoomPinchDist=0};
  img.addEventListener('pointerup',release);
  img.addEventListener('pointercancel',release);
}
const _openImage=window.openImage;
if(typeof _openImage==='function'){
  window.openImage=function(src){
    ensureZoomUI();resetZoom();pauseTimer();
    _openImage(src);
    const modal=document.getElementById('imageModal');
    try{modal?.requestFullscreen?.().catch(()=>{})}catch(e){}
    applyZoom();
  };
}
const _closeImage=window.closeImage;
if(typeof _closeImage==='function'){
  window.closeImage=function(){
    _closeImage();resetZoom();resumeTimer();
    try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}
  };
}

/* ---------- render: reset pewności, timer, HUD ---------- */
const _render=window.render;
window.render=function(){
  pendingConf=null;
  questionShownAt=Date.now();
  _render();
  updateHud();
  decorateTwinQuestion(pool[current]);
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
  if(activeMachine==='cranes'&&(q.id===670||q.id===671)){
    return 'Kotwica: przeciążenie = powyżej 100%, czerwona i ciągły; ostrzeżenie = 90–95%, żółta i przerywany. Żółty ostrzega i pika, czerwony alarmuje i wyje.';
  }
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
    const wasOvertime=timerPhase==='overtime';
    const overtimeSec=wasOvertime?timerOvertime:0;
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
    s.log.push({id:item.id,chosen:idx,correct:item.correct,isGood:!!isGood,conf,sec:elapsed||null,dept:deptOf(item),overtime:wasOvertime,overtimeSec});
    s.conf[conf].n++;if(isGood)s.conf[conf].ok++;
    const cal=calibrationPoints(conf,isGood);
    s.calibrationPoints+=cal;s.calibrationMax+=5;
    if(wasOvertime){s.overtimeAnswers++;adhd().totals.overtimeAnswers++}
    if(s.kind==='twins')s.twinResults[item.id]={isGood:!!isGood,chosen:idx,conf};
    if(isGood){
      s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);s.wrongStreak=0;
      /* miękki timer po czasie: bez punktów za szybkość/mnożnika, bez kary */
      s.points+=(wasOvertime?10:10*multiplier())+cal;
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
    a.totals.points+=isGood?(wasOvertime?10:10*multiplier())+cal:cal;
    a.totals.calibrationPoints+=cal;a.totals.answers++;
    saveAdhd();
    feedbackFx(isGood);
    showExplanationBox(item,idx,isGood);
    showTwinCompare(item);
    if(wasOvertime){
      const fb=document.getElementById('feedback');
      if(fb)fb.textContent+=' 🌿 Odpowiedź po czasie: bez kary, bez punktów za szybkość.';
    }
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
  const wrong=s.log.filter(x=>!x.isGood&&!x.timeout);
  const lines=[
    '🧾 Raport ADHD '+ADHD_VERSION+' — '+MODES[s.kind].name+' ('+MACHINE_META[activeMachine].name+')',
    'Wynik: '+correct+'/'+answeredCount+' ('+pct(correct,answeredCount)+'%) • punkty: '+s.points+' • czas: '+Math.floor(durationSec/60)+' min '+(durationSec%60)+' s • '+(completed?'ukończona':'przerwana bez kary'),
    'Seria: najlepsza '+s.bestStreak+' • maks. błędów z rzędu '+s.maxWrongStreak+(s.timeouts?' • timeouty '+s.timeouts+' (nie błędy wiedzy)':'')+(s.overtimeAnswers?' • odpowiedzi po czasie '+s.overtimeAnswers+' (miękki timer, bez kary)':''),
    'Kalibracja pewności: '+(calibrationSummary(s)||'brak oznaczeń pewności')+' • punkty kalibracji '+s.calibrationPoints+'/'+s.calibrationMax,
  ];
  if(s.kind==='boss')lines.push('Boss działu '+(s.bossDept||'')+': '+(s.bossDefeated?'POKONANY 🏆':'HP zostało '+Math.max(0,s.bossHp)+'/'+s.bossMax));
  if(s.kind==='repair')lines.push('Naprawione pytania (2× dobrze): '+[...s.repairedIds].join(', ')||'brak');
  if(s.kind==='twins'){
    const done=s.twinPairs.filter(pair=>s.twinResults[pair.a.id]&&s.twinResults[pair.b.id]);
    const both=done.filter(pair=>s.twinResults[pair.a.id].isGood&&s.twinResults[pair.b.id].isGood);
    const one=done.filter(pair=>s.twinResults[pair.a.id].isGood!==s.twinResults[pair.b.id].isGood);
    lines.push('👯 Bliźniaki: par '+done.length+'/'+s.twinPairs.length+' • obie dobrze '+both.length+' • tylko jedna dobrze '+one.length+' • żadna '+(done.length-both.length-one.length));
    done.forEach((pair,i)=>{
      lines.push('- Para '+(i+1)+' pyt. '+pair.a.id+'/'+pair.b.id+': kotwica A „'+twinAnchorFor(pair,pair.a).join(', ')+'” '+(s.twinResults[pair.a.id].isGood?'✅':'❌')+', kotwica B „'+twinAnchorFor(pair,pair.b).join(', ')+'” '+(s.twinResults[pair.b.id].isGood?'✅':'❌')+'. '+twinRule(pair));
    });
  }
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
  s.log.filter(x=>!x.timeout).forEach(x=>{byDept[x.dept]=byDept[x.dept]||{n:0,ok:0};byDept[x.dept].n++;if(x.isGood)byDept[x.dept].ok++});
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
  const answeredCount=answersLog.filter(x=>!x.timeout).length;
  const durationSec=Math.max(1,Math.round((Date.now()-s.startedAt)/1000));
  const deptStats={};
  s.log.filter(x=>!x.timeout).forEach(x=>{deptStats[x.dept]=deptStats[x.dept]||{n:0,ok:0};deptStats[x.dept].n++;if(x.isGood)deptStats[x.dept].ok++});
  const twinDone=s.kind==='twins'?s.twinPairs.filter(pair=>s.twinResults[pair.a.id]&&s.twinResults[pair.b.id]):[];
  const twinBoth=twinDone.filter(pair=>s.twinResults[pair.a.id].isGood&&s.twinResults[pair.b.id].isGood).length;
  if(s.kind==='twins'&&twinDone.length){const aa=adhd();aa.totals.twinPairs+=twinDone.length;aa.totals.twinPairsBoth+=twinBoth}
  const record={
    at:new Date().toISOString(),kind:s.kind,machine:activeMachine,
    machineName:MACHINE_META[activeMachine].name,answered:answeredCount,correct,
    pct:pct(correct,answeredCount),maxWrongStreak:s.maxWrongStreak,bestStreak:s.bestStreak,
    completed:!!completed,durationSec,points:s.points,timeouts:s.timeouts,overtimeAnswers:s.overtimeAnswers||0,twinPairs:twinDone.length,twinPairsBoth:twinBoth,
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
    <p class="small">⭐ ${s.points} pkt • 🔥 najlepsza seria ${s.bestStreak} • maks. błędów z rzędu ${s.maxWrongStreak} • ⏱️ ${Math.floor(durationSec/60)} min ${durationSec%60} s${s.timeouts?' • timeouty '+s.timeouts+' (nie błędy wiedzy)':''}${s.overtimeAnswers?' • po czasie '+s.overtimeAnswers+' (bez kary)':''}</p>
    <p class="small"><b>Kalibracja pewności:</b> ${esc(calibrationSummary(s)||'brak oznaczeń — następnym razem zaznacz Pewny / Waham się / Strzał przed odpowiedzią')} • punkty ${s.calibrationPoints}/${s.calibrationMax}</p>
    ${s.kind==='boss'?`<p class="small">👹 Boss działu ${esc(s.bossDept||'')}: ${s.bossDefeated?'<b>POKONANY 🏆</b>':'HP zostało '+Math.max(0,s.bossHp)+'/'+s.bossMax}</p>`:''}
    ${s.kind==='repair'?`<p class="small">🩹 Naprawione (2× dobrze): ${s.repairedIds.size}${s.repairedIds.size?' — pytania '+[...s.repairedIds].join(', '):''}</p>`:''}
    ${s.kind==='twins'?`<p class="small">👯 <b>Bliźniaki:</b> par ${twinDone.length}/${s.twinPairs.length} • obie dobrze ${twinBoth} • rozróżnianie ${twinDone.length?Math.round(twinBoth/twinDone.length*100):0}%</p>`:''}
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
    timeouts:sum(s=>s.timeouts),overtimeAnswers:sum(s=>s.overtimeAnswers),twinPairs:sum(s=>s.twinPairs),twinPairsBoth:sum(s=>s.twinPairsBoth),completed:list.filter(s=>s.completed).length,
    interrupted:list.filter(s=>!s.completed).length,durationSec:sum(s=>s.durationSec),
    points:sum(s=>s.points)
  };
}
function aggregateRecommendation(cur){
  if(!cur.sessions)return 'zrób jedną krótką Błyskawicę 10 pytań z zaznaczaniem pewności, potem wyślij Muse ten raport.';
  const weak=Object.entries(cur.depts).filter(([,v])=>v.n>=5).sort((a,b)=>pct(a[1].ok,a[1].n)-pct(b[1].ok,b[1].n))[0];
  if(cur.cleanErrors>=3)return 'zacznij od naprawy czystych błędów w SRS, potem jedna Błyskawica 10 pytań.';
  if(weak&&pct(weak[1].ok,weak[1].n)<70)return 'następna sesja: Boss działu „'+weak[0]+'” albo naprawa błędów z tego działu.';
  if(cur.timeouts>=Math.max(3,cur.answered*0.15))return 'zostaw miękki timer i czas na czytanie, potem zrób 10 pytań z zaznaczaniem pewności.';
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
    'Serie: najlepsza '+cur.bestStreak+' • maks. błędów z rzędu '+cur.maxWrongStreak+' (śr. maks. '+cur.avgMaxWrongStreak+') • timeouty '+cur.timeouts+' (nie błędy wiedzy) • odpowiedzi po czasie '+cur.overtimeAnswers+' (miękki timer)',
    '👯 Bliźniaki: par '+cur.twinPairs+' • obie dobrze '+cur.twinPairsBoth+(cur.twinPairs?' ('+pct(cur.twinPairsBoth,cur.twinPairs)+'%)':''),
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
  const a=adhd(),d=weakestDept(),hard=hardPoolList(),twinPairs=detectTwinPairs();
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
          ${kind==='twins'?`<small>👯 Wykrytych par w module: ${twinPairs.length} • sesja 5 par / 10 pytań</small>`:''}
        </button>`).join('')}
    </div>
    <h2 style="margin-top:16px">Ustawienia bodźców</h2>
    <div class="row">
      <button class="secondary" onclick="adhdTogglePref('sound')">${a.prefs.sound?'🔔 Dźwięk: WŁ':'🔕 Dźwięk: WYŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('vibrate')">${a.prefs.vibrate?'📳 Wibracja: WŁ':'📴 Wibracja: WYŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('voiceAuto')">${a.prefs.voiceAuto?'🔊 Auto-czytanie: WŁ':'🔇 Auto-czytanie: WYŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('softTimer')">${a.prefs.softTimer?'🌿 Timer miękki: WŁ':'⏱️ Timer twardy: WŁ'}</button>
      <button class="secondary" onclick="adhdTogglePref('readingTime')">${a.prefs.readingTime?'📖 Czas na czytanie: WŁ':'📖 Czas na czytanie: WYŁ'}</button>
      <label class="small">Timer błyskawicy:
        <select onchange="adhdSetSeconds(this.value)">
          ${[10,15,20,30,45].map(s=>`<option value="${s}"${+a.prefs.seconds===s?' selected':''}>${s} s/pytanie</option>`).join('')}
        </select></label>
    </div>
    <p class="small" style="margin-top:10px">🎤 Głos: czytanie pytań ${ttsOk?'dostępne':'niedostępne w tej przeglądarce'} • odpowiadanie głosem ${voiceOk?'dostępne (powiedz A/B/C/D)':'niedostępne w tej przeglądarce — na Androidzie zwykle działa w Chrome; fallback to klikanie'}.</p>
    <p class="small">⏱️ Timer Błyskawicy: najpierw czas na przeczytanie pytania i odpowiedzi, diagramy minimum 60 s, zoom diagramu pauzuje timer. Timer miękki po czasie zostawia pytanie bez kary i bez punktów za szybkość; twardy timeout liczy się osobno, nie jako błąd wiedzy ani SRS.</p>
    <p class="small">👯 Bliźniaki: wykrytych par w tym module: <b>${twinPairs.length}</b>. Sesja pokazuje pytanie A, potem bliźniaka B, podświetla słowo kotwicy i raportuje rozróżnianie par.</p>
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
    btn.innerHTML='⚡ ADHD 8.3<small>błyskawica • bliźniaki • boss działu • naprawa błędów • trudne pytania • głos</small>';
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
window.__adhdTwinPairs=detectTwinPairs;
window.__adhdChooseTwinPairs=chooseTwinPairs;
window.__adhdTimerState=()=>({phase:timerPhase,left:timerLeft,total:timerTotal,readingLeft:timerReadingLeft,overtime:timerOvertime,paused:timerPaused});
window.__adhdReadingSeconds=readingSecondsFor;
window.__adhdCountdownSeconds=countdownSecondsFor;
window.__adhdAllSessions=allAdhdSessions;
})();
