
// 7.6.1: odmiana liczebników i centralna obsługa ekranów.
function plural761(n,one,few,many){n=Math.abs(Number(n)||0);if(n===1)return one;const d=n%10,h=n%100;return d>=2&&d<=4&&!(h>=12&&h<=14)?few:many}
function questionsWord761(n){return plural761(n,'pytanie','pytania','pytań')}
function daysWord761(n){return plural761(n,'dzień','dni','dni')}
function attemptsWord761(n){return plural761(n,'próba','próby','prób')}
function errorsWord761(n){return plural761(n,'błąd','błędy','błędów')}
const SCREEN_IDS_761=['machinePicker','setup','dashboard','quiz','academy','oralTrainer','result','stats','browser','questionDetail','diagnostics','achievements','syncPanel','mentorPanel','dailyPanel','weakMapPanel','otcPanel','deptPanel','examPlanPanel','settingsPanel'];
function hideAllScreens761(except=null){SCREEN_IDS_761.forEach(id=>{if(id!==except)document.getElementById(id)?.classList.add('hidden')});document.getElementById('brakeOverlay')?.classList.add('hidden')}
function visibleScreen761(){return SCREEN_IDS_761.find(id=>{const el=document.getElementById(id);return el&&!el.classList.contains('hidden')})||null}
function activeNavForScreen761(screen){
  if(!screen||screen==='dashboard')return 'start';
  if(screen==='browser'||screen==='questionDetail')return 'baza';
  if(screen==='stats'||screen==='achievements')return 'postep';
  if(screen==='settingsPanel'||screen==='syncPanel'||screen==='diagnostics'||screen==='machinePicker')return 'wiecej';
  return 'nauka';
}
function updateBottomNav761(){
  const nav=document.getElementById('bottomNav');if(!nav)return;
  const active=activeNavForScreen761(visibleScreen761());
  nav.querySelectorAll('button[data-nav]').forEach(b=>{
    const on=b.dataset.nav===active;
    b.classList.toggle('active',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
}
function scrollTop761(){try{window.scrollTo({top:0,behavior:'auto'})}catch(e){window.scrollTo(0,0)}}
const MACHINE_META={
  cranes:{name:'Żurawie wieżowe',short:'Żurawie',emoji:'🏗️',questions:CRANE_QUESTIONS,images:310,key:'udt_zurawie_v2',session:'udt_zurawie_v2_session'},
  excavators:{name:'Koparki jednonaczyniowe kl. I',short:'Koparki',emoji:'🚜',questions:EXCAVATOR_QUESTIONS,images:50,key:'udt_koparki_kl1_v1',session:'udt_koparki_kl1_v1_session'},
  backhoes:{name:'Koparkoładowarki kl. III',short:'Koparkoład.',emoji:'🚜',questions:BACKHOE_QUESTIONS,images:50,key:'udt_koparkoladowarki_kl3_v1',session:'udt_koparkoladowarki_kl3_v1_session'},
  loaders:{name:'Ładowarki jednonaczyniowe kl. I',short:'Ładowarki',emoji:'🚜',questions:LOADER_QUESTIONS,images:50,key:'udt_ladowarki_kl1_v1',session:'udt_ladowarki_kl1_v1_session'},
  forklifts2:{name:'Wózki widłowe II WJO',short:'Wózki II',emoji:'🛺',questions:FORKLIFT2_QUESTIONS,images:290,key:'udt_wozki_ii_wjo_v1',session:'udt_wozki_ii_wjo_v1_session'},
  forklifts1:{name:'Wózki specjalizowane I WJO',short:'Wózki I',emoji:'🛺',questions:FORKLIFT1_QUESTIONS,images:74,key:'udt_wozki_i_wjo_v1',session:'udt_wozki_i_wjo_v1_session'}
};
function resolveImg(src){if(!src)return '';if(src.startsWith('wozek:'))return (typeof FORKLIFT_IMAGES!=='undefined'&&FORKLIFT_IMAGES[src.slice(6)])||'';return src}
const HAD_ACTIVE_MACHINE=!!localStorage.getItem('udt_active_machine');
let activeMachine=localStorage.getItem('udt_active_machine')||'cranes';
if(!MACHINE_META[activeMachine])activeMachine='cranes';
let QUESTIONS=MACHINE_META[activeMachine].questions;


let KEY=MACHINE_META[activeMachine].key;
let SESSION_KEY=MACHINE_META[activeMachine].session;
const defaultState=()=>({theme:'dark',stats:{},favorites:[],history:[],notes:{},studyDays:[],weakSessionSeq:0,xp:0,totalCorrect:0,currentStreakCorrect:0,bestStreakCorrect:0});
let activeWeaknessSession=false;let state=loadState(), pool=[], current=0, correct=0, answered=false, mode='learn', answersLog=[];let examSimulator=false,examDeadline=0,examStartedAt=0,examTimerHandle=null,examAnswers={},examFlags=new Set();

function updateMachineUI(){
  const m=MACHINE_META[activeMachine];
  QUESTIONS=m.questions;KEY=m.key;SESSION_KEY=m.session;
  const sub=document.getElementById('appSubtitle');if(sub)sub.textContent=`${m.emoji} ${m.name} • ${QUESTIONS.length} pytań • ${m.images} ilustracji • nauka offline`;
  const lab=document.getElementById('moduleButtonLabel');if(lab)lab.textContent=m.short;
  const c=document.getElementById('count');if(c){c.max=QUESTIONS.length;if(Number(c.value)>QUESTIONS.length)c.value=Math.min(20,QUESTIONS.length)}
  const rf=document.getElementById('rangeFrom');if(rf)rf.max=QUESTIONS.length;
  const rt=document.getElementById('rangeTo');if(rt){rt.max=QUESTIONS.length;rt.value=QUESTIONS.length}
  document.getElementById('machineCranes')?.classList.toggle('active',activeMachine==='cranes');
  document.getElementById('machineExcavators')?.classList.toggle('active',activeMachine==='excavators');
  document.getElementById('machineBackhoes')?.classList.toggle('active',activeMachine==='backhoes');
  document.getElementById('machineLoaders')?.classList.toggle('active',activeMachine==='loaders');
  document.getElementById('machineForklifts2')?.classList.toggle('active',activeMachine==='forklifts2');
  document.getElementById('machineForklifts1')?.classList.toggle('active',activeMachine==='forklifts1');
  updateModuleBadges();
}
function setMachine(id){
  if(!MACHINE_META[id])return false;
  clearInterval(examTimerHandle);
  activeMachine=id;
  localStorage.setItem('udt_active_machine',id);
  QUESTIONS=MACHINE_META[id].questions;KEY=MACHINE_META[id].key;SESSION_KEY=MACHINE_META[id].session;
  state=loadState();activeWeaknessSession=false;pool=[];current=0;correct=0;answered=false;answersLog=[];examSimulator=false;examAnswers={};examFlags=new Set();
  updateMachineUI();updateDashboard();updatePoolInfo();
  return true;
}
function showMachinePicker(addHistory=true){
  clearInterval(examTimerHandle);examSimulator=false;
  hideAllScreens761('machinePicker');
  document.getElementById('machinePicker')?.classList.remove('hidden');
  if(addHistory && history.state?.udtView!=='modules')history.pushState({udtView:'modules'},'');
  updateBottomNav761();scrollTop761();
}
function hideMachinePicker(){document.getElementById('machinePicker')?.classList.add('hidden');updateBottomNav761()}
function closeMachinePicker(){
  hideMachinePicker();
  // 7.6.1: zamknięcie wyboru modułu wraca na Start, a nie na pusty ekran.
  if(!visibleScreen761())backToMenu();else updateBottomNav761();
}
function enterMachine(id,addHistory=true){
  if(!setMachine(id))return;
  hideMachinePicker();backToMenu();
  if(addHistory && (history.state?.udtView!=='module' || history.state?.machine!==id))history.pushState({udtView:'module',machine:id},'');
}
function selectMachine(id){enterMachine(id,true)}
function migrateLegacySRS(x){
  x=x&&typeof x==='object'?x:{};
  x.stats=x.stats&&typeof x.stats==='object'?x.stats:{};
  // 5.3: state.stats jest jedynym źródłem prawdy dla SRS.
  // Starsze 5.2 zapisywało równolegle state.srs; migrujemy tylko brakujące dane,
  // a następnie usuwamy duplikat, żeby dashboard i sesje liczyły dokładnie to samo.
  const legacy=x.srs&&typeof x.srs==='object'?x.srs:null;
  if(!legacy)return x;
  for(const [id,old] of Object.entries(legacy)){
    const st=x.stats[id];
    if(!st||!old)continue;
    const hasCanonical=Number(st.lastAttempt)>0||Number(st.due)>0||Number(st.srsLevel)>0;
    if(!hasCanonical){
      st.srsLevel=Math.max(0,Math.min(6,Number(old.box)||0));
      st.due=Number(old.due)||0;
      st.lastAttempt=Number(old.last)||0;
    }
  }
  delete x.srs;
  return x;
}
// 7.2.4: jednorazowe wyzerowanie statystyk pytań, w których poprawiono odpowiedź w bazie (tylko moduł żurawi).
// Zostają notatki, ulubione, historia i statystyki pozostałych pytań.
const CONTENT_FIXES=[{id:'crane-answers-7.2.3',machine:'cranes',questionIds:['205','294','443','598','715']}];
function applyContentFixes(x){
  try{
    x.contentFixes=Array.isArray(x.contentFixes)?x.contentFixes:[];
    let changed=false;
    for(const f of CONTENT_FIXES){
      if(f.machine!==activeMachine||x.contentFixes.includes(f.id))continue;
      for(const id of f.questionIds){if(x.stats&&x.stats[id]){delete x.stats[id];changed=true}}
      x.contentFixes.push(f.id);changed=true;
    }
    if(changed)localStorage.setItem(KEY,JSON.stringify(x));
  }catch(e){}
  return x;
}
function loadState(){const rawText=localStorage.getItem(KEY);try{const raw=JSON.parse(rawText||'{}');const x={...defaultState(),...raw};x.stats=x.stats||{};x.favorites=Array.isArray(x.favorites)?x.favorites:[];x.history=Array.isArray(x.history)?x.history:[];x.notes=x.notes||{};x.studyDays=Array.isArray(x.studyDays)?x.studyDays:[];return applyContentFixes(migrateLegacySRS(x))}catch(e){try{if(rawText)localStorage.setItem(KEY+'_corrupt_'+Date.now(),rawText)}catch(_){}return defaultState()}}
let __saveQuotaWarned=false;
function saveState(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){if(!__saveQuotaWarned){__saveQuotaWarned=true;alert('⚠️ Nie udało się zapisać postępu — pamięć przeglądarki może być pełna. Zrób pełną kopię w ULTRA → Dane i usuń stare migawki.')}}updateDashboard();updateModuleBadges()}
function statFor(id){
  const k=String(id);
  const st=state.stats[k]||(state.stats[k]={attempts:0,correct:0,wrong:0,weakStreak:0});
  st.attempts=Number(st.attempts)||0;
  st.correct=Number(st.correct)||0;
  st.wrong=Number(st.wrong)||0;
  st.weakStreak=Number(st.weakStreak)||0;
  st.srsLevel=Number(st.srsLevel)||0;
  st.due=Number(st.due)||0;
  st.lastAttempt=Number(st.lastAttempt)||0;
  return st
}
// Niezależny od SRS trening słabości: pięć sukcesów w odstępach czasowych.
const WEAK_TARGET=5;
const WEAK_WAIT_HOURS=[0,24,48,72,96]; // po sukcesach 1/5, 2/5, 3/5, 4/5
function weakProgress(st){return Math.max(0,Math.min(WEAK_TARGET,Number(st?.weakStreak)||0))}
function weakNextDue(st){
  const progress=weakProgress(st);
  if(progress===0||progress>=WEAK_TARGET)return 0;
  // Starsze postępy bez znacznika czasu: zachowujemy punkty, nie blokujemy pytania.
  const last=Number(st?.lastWeakSuccessAt)||0;
  return last ? last+WEAK_WAIT_HOURS[progress]*3600000 : 0;
}
function weakReady(st,now=Date.now()){return weakNextDue(st)<=now}
function registerWeakAnswer(st,isGood){
  if(!isGood){st.weakStreak=0;st.lastWeakSuccessAt=0;return false}
  if(!weakReady(st))return false;
  const session=Number(state.weakSessionSeq)||0;
  if(st.lastWeakSuccessSession===session)return false;
  st.lastWeakSuccessSession=session;
  st.weakStreak=Math.min(WEAK_TARGET,weakProgress(st)+1);
  st.lastWeakSuccessAt=Date.now();
  return true;
}
function weakWaitText(ms){
  const hours=Math.ceil(Math.max(0,ms)/3600000);
  return hours>=24?`${Math.ceil(hours/24)} dni`:`${hours} godz.`;
}
const SRS_INTERVAL_DAYS=[0,1,3,7,14,30,60];
function migrateAllStoredSRS(){
  for(const m of Object.values(MACHINE_META)){
    try{
      const raw=localStorage.getItem(m.key);if(!raw)continue;
      const parsed=JSON.parse(raw);if(!parsed?.srs)continue;
      localStorage.setItem(m.key,JSON.stringify(migrateLegacySRS(parsed)));
    }catch(e){console.warn('SRS migration skipped for',m.key,e)}
  }
}
migrateAllStoredSRS();
function updateSRS(st,isGood){
  const now=Date.now();
  if(Number(st.lastAttempt)>0)srsCountReview();
  st.lastAttempt=now;
  // 7.2.1: błąd cofa poziom o 2 (nie do zera), żeby pytania znane wcześniej nie wracały co chwilę.
  if(isGood)st.srsLevel=Math.min(SRS_INTERVAL_DAYS.length-1,(Number(st.srsLevel)||0)+1);else st.srsLevel=Math.max(0,(Number(st.srsLevel)||0)-2);
  const days=isGood?SRS_INTERVAL_DAYS[st.srsLevel]:0;
  st.due=now+days*86400000;
}
// 7.2.1: kolejka SRS z dziennym limitem.
// - srsDueQuestions(): wszystkie zaległe, BEZ pytań już odpowiedzianych dzisiaj (wracają jutro, więc kolejka realnie maleje),
// - srsTodayQueue(): tyle pytań, ile zostało do dziennego limitu (najsłabsze i najbardziej zaległe najpierw).
function srsDayKey(){const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
function srsStartOfToday(){const d=new Date();d.setHours(0,0,0,0);return d.getTime()}
function srsDoneToday(){const x=state.srsDone;return x&&x.d===srsDayKey()?Number(x.n)||0:0}
function srsCountReview(){const k=srsDayKey();if(!state.srsDone||state.srsDone.d!==k)state.srsDone={d:k,n:0};state.srsDone.n++}
function srsDailyLimit(){const v=state.settings&&state.settings.srsLimit;if(v===0)return 0;return Number(v)>0?Number(v):60}
function srsDueQuestions(){const now=Date.now(),t0=srsStartOfToday();return QUESTIONS.filter(q=>{const st=state.stats[q.id];return st&&st.attempts>0&&(!st.due||st.due<=now)&&!(Number(st.lastAttempt)>=t0)})}
function srsTodayQueue(){const lim=srsDailyLimit(),all=srsDueQuestions().sort((a,b)=>{const x=state.stats[a.id],y=state.stats[b.id];return ((x.srsLevel||0)-(y.srsLevel||0))||((x.due||0)-(y.due||0))});if(!lim)return all;return all.slice(0,Math.max(0,lim-srsDoneToday()))}
function moduleMasteryPercent(id){
  const m=MACHINE_META[id];if(!m)return 0;let st;try{st=JSON.parse(localStorage.getItem(m.key)||'{}').stats||{}}catch{st={}}
  const sum=m.questions.reduce((a,q)=>{const x=st[q.id];if(!x||x.attempts<2)return a;const r=x.correct/Math.max(1,x.attempts);return a+(x.attempts>=3&&r>=.8?1:r>=.5?.5:.15)},0);
  return Math.round(sum/Math.max(1,m.questions.length)*100)
}
function updateModuleBadges(){
  const map={cranes:'badgeCranes',excavators:'badgeExcavators',backhoes:'badgeBackhoes',loaders:'badgeLoaders',forklifts2:'badgeForklifts2',forklifts1:'badgeForklifts1'};
  for(const [id,elid] of Object.entries(map)){const el=document.getElementById(elid);if(!el)continue;const pct=id===activeMachine?masteryPercent():moduleMasteryPercent(id);el.classList.toggle('hidden',pct<90);el.title=`Opanowanie: ${pct}%`}
}
function isWeakQuestion(q){
  const st=state.stats[q.id];
  return !!st && (st.wrong||0)>0 && weakProgress(st)<WEAK_TARGET
}
function weaknessWeight(q){
  const st=state.stats[q.id];
  if(!st)return -1;
  const rate=(st.correct||0)/Math.max(1,st.attempts||0);
  return (st.wrong||0)*35+(1-rate)*100-Math.min(weakProgress(st),WEAK_TARGET)*30+Math.min(st.attempts||0,10)
}
function weaknessQuestions(){
  return QUESTIONS.filter(q=>isWeakQuestion(q)&&weakReady(state.stats[q.id])).sort((a,b)=>{
    // W pierwszej kolejności pytania niepokazywane w ostatniej sesji.
    const recentA=Number(state.stats[a.id]?.lastWeakShownSession)||0;
    const recentB=Number(state.stats[b.id]?.lastWeakShownSession)||0;
    return recentA-recentB || weaknessWeight(b)-weaknessWeight(a);
  })
}
function startWeaknessTraining(){
  const list=weaknessQuestions();
  if(!list.length){
    const waiting=QUESTIONS.filter(isWeakQuestion).length;const msg=waiting?'Wszystkie słabości czekają na zaplanowaną powtórkę. Wróć później — nie trzeba ich zaliczać na siłę.':'Brak aktywnych słabości. Pytanie wypada po 5 poprawnych odpowiedziach rozłożonych w czasie.';
    const err=document.getElementById('setupError');if(err)err.textContent=msg;else alert(msg);
    return
  }
  document.getElementById('mode').value='learn';
  const count=Math.min(Math.max(1,Number(document.getElementById('count').value)||20),list.length);
  startWeakPool(list.slice(0,count))
}
function startWeakPool(selected){
  state.weakSessionSeq=(Number(state.weakSessionSeq)||0)+1;
  selected.forEach(q=>{statFor(q.id).lastWeakShownSession=state.weakSessionSeq});
  saveState();
  activeWeaknessSession=true;
  startNew(selected);
}
function calendarDayKey(date=new Date()){const x=new Date(date);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)}
function todayKey(){return calendarDayKey()}
function registerStudyDay(){const d=todayKey();if(!state.studyDays.includes(d)){state.studyDays.push(d);state.studyDays=state.studyDays.slice(-400)}}
function registerAnswerToday761(n=1){const d=todayKey();if(!state.todayAnswers||state.todayAnswers.d!==d)state.todayAnswers={d,n:0};state.todayAnswers.n+=Math.max(0,Number(n)||0)}
function answersToday761(){
  const d=todayKey(),t0=srsStartOfToday();
  const counted=state.todayAnswers&&state.todayAnswers.d===d?Number(state.todayAnswers.n)||0:0;
  const fromHistory=(state.history||[]).filter(h=>calendarDayKey(new Date(h.date))===d).reduce((sum,h)=>sum+(Number(h.count)||0),0);
  const distinctToday=QUESTIONS.filter(q=>(Number(state.stats[q.id]?.lastAttempt)||0)>=t0).length;
  return Math.max(counted,fromHistory,distinctToday);
}
function studyStreak(){const set=new Set(state.studyDays);let d=new Date(),n=0;for(;;){const k=calendarDayKey(d);if(!set.has(k))break;n++;d.setDate(d.getDate()-1)}return n}
function masteryFor(q){const s=state.stats[q.id];if(!s||s.attempts<2)return 0;const rate=s.correct/s.attempts;if(s.attempts>=3&&rate>=.8)return 1;if(rate>=.5)return .5;return .15}
function masteryPercent(){return Math.round(QUESTIONS.reduce((a,q)=>a+masteryFor(q),0)/QUESTIONS.length*100)}
function xpLevel(){const xp=state.xp||0,level=Math.floor(Math.sqrt(xp/100))+1,start=(level-1)**2*100,end=level**2*100;return {level,start,end,pct:Math.round((xp-start)/Math.max(1,end-start)*100)}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function clean(t){return String(t||'').replace(/\s+/g,' ').trim()}
function smartWeight(q){const st=state.stats[q.id];if(!st||!st.attempts)return 65+Math.random()*18;const rate=st.correct/st.attempts,now=Date.now(),dueBoost=(!st.due||st.due<=now)?140:Math.max(0,50-(st.due-now)/86400000);return dueBoost+(1-rate)*100+Math.min(st.wrong,5)*14-Math.min(st.srsLevel||0,6)*4+Math.random()*8}
function filteredQuestions(){const source=document.getElementById('source').value;let list=[...QUESTIONS];if(source==='smart'){list.sort((a,b)=>smartWeight(b)-smartWeight(a));return list}if(source==='weaknesses'){return weaknessQuestions()}if(source==='images')list=list.filter(q=>q.img);if(source==='noimages')list=list.filter(q=>!q.img);if(source==='wrong')list=list.filter(q=>(state.stats[q.id]?.wrong||0)>0);if(source==='unseen')list=list.filter(q=>(state.stats[q.id]?.attempts||0)===0);if(source==='favorites')list=list.filter(q=>state.favorites.includes(q.id));if(source==='range'){const a=+document.getElementById('rangeFrom').value||1,b=+document.getElementById('rangeTo').value||949;list=list.filter(q=>q.id>=Math.min(a,b)&&q.id<=Math.max(a,b))}if(source==='hard')list=list.filter(q=>(state.stats[q.id]?.attempts||0)>0).sort((a,b)=>{const sa=state.stats[a.id],sb=state.stats[b.id];return (sa.correct/sa.attempts)-(sb.correct/sb.attempts)||(sb.attempts-sa.attempts)});else shuffle(list);return list}
function updatePoolInfo(){const list=filteredQuestions();document.getElementById('poolInfo').textContent=`Dostępnych w tej puli: ${list.length}.`}
function seededShuffle(list,seed){let a=[...list],x=seed>>>0;for(let i=a.length-1;i>0;i--){x=(x*1664525+1013904223)>>>0;const j=x%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function startDailyChallenge(){const d=new Date(),seed=Number(`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`);document.getElementById('mode').value='learn';examSimulator=false;startNew(seededShuffle(QUESTIONS,seed).slice(0,20))}
// Parametry egzaminu teoretycznego UDT (praktyka egzaminacyjna):
// 15 losowych pytań, 30 minut, zaliczenie od 11 poprawnych (maks. 4 błędne).
const EXAM_SIM_PARAMS={questions:15,minutes:30,passCorrect:11,maxWrong:4};
function examSimVerdict(correctCount,total){
  const errors=Math.max(0,total-correctCount);
  return {pass:correctCount>=EXAM_SIM_PARAMS.passCorrect,errors,errorsLeft:EXAM_SIM_PARAMS.maxWrong-errors};
}
function startExamSimulator(){document.getElementById('mode').value='exam';examSimulator=true;activeWeaknessSession=false;examAnswers={};examFlags=new Set();examStartedAt=Date.now();examDeadline=examStartedAt+EXAM_SIM_PARAMS.minutes*60*1000;startNew(shuffle([...QUESTIONS]).slice(0,EXAM_SIM_PARAMS.questions));startExamTimer()}
function startExamTimer(){clearInterval(examTimerHandle);const stat=document.getElementById('timerStat'),out=document.getElementById('examTimer');if(!examSimulator){stat.classList.add('hidden');out.classList.remove('timer-danger');return}stat.classList.remove('hidden');const tick=()=>{const left=Math.max(0,examDeadline-Date.now()),sec=Math.ceil(left/1000),m=Math.floor(sec/60),s=sec%60;out.textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;out.classList.toggle('timer-danger',sec<=300);if(left<=0){clearInterval(examTimerHandle);alert('Czas minął. Test zostanie zakończony.');finish(true)}};tick();examTimerHandle=setInterval(tick,1000)}
function startNew(customPool=null){
  document.getElementById('setupError').textContent='';
  mode=document.getElementById('mode').value;
  // 7.6.1: tryb „Egzamin” w Nowej sesji ABC to ten sam symulator UDT:
  // 15 pytań, 30 minut, zaliczenie od 11/15, bez podpowiedzi w trakcie.
  const examFromSetup=!customPool&&mode==='exam';
  if(examFromSetup){
    examSimulator=true;activeWeaknessSession=false;examAnswers={};examFlags=new Set();
    examStartedAt=Date.now();examDeadline=examStartedAt+EXAM_SIM_PARAMS.minutes*60*1000;
    document.getElementById('count').value=EXAM_SIM_PARAMS.questions;
  }else if(!customPool)examSimulator=false;
  activeWeaknessSession=customPool?activeWeaknessSession:document.getElementById('source').value==='weaknesses';
  let list=customPool||filteredQuestions();
  let n=examFromSetup?EXAM_SIM_PARAMS.questions:Math.max(1,Math.min(parseInt(document.getElementById('count').value||20,10),list.length));
  if(!list.length){document.getElementById('setupError').textContent=document.getElementById('source').value==='weaknesses'&&QUESTIONS.some(isWeakQuestion)?'Wszystkie słabości czekają na kolejny termin powtórki.':'Ta pula jest pusta. Najpierw przerób kilka pytań albo dodaj ulubione.';return}
  pool=customPool?[...customPool]:list.slice(0,n);
  // Każda sesja ma własny numer dla treningu słabości, także sesja zwykła
  // i pojedyncze pytanie z Bazy — poprawna odpowiedź zawsze liczy się do
  // postępu słabości (z zachowaniem odstępów czasowych).
  state.weakSessionSeq=(Number(state.weakSessionSeq)||0)+1;
  if(document.getElementById('source').value==='weaknesses'||activeWeaknessSession){
    pool.forEach(q=>{statFor(q.id).lastWeakShownSession=state.weakSessionSeq});
  }
  saveState();
  current=0;correct=0;answered=false;answersLog=[];showQuiz();saveSession();render();
  if(examSimulator)startExamTimer();
}
function showQuiz(){hideAllScreens761('quiz');const q=document.getElementById('quiz');q.classList.remove('hidden');q.classList.toggle('exam-mode',examSimulator);updateBottomNav761();scrollTop761()}
let answerStartedAt=Date.now();
const answerEffects=[];
function addAnswerEffect(fn){if(typeof fn==='function'&&!answerEffects.includes(fn))answerEffects.push(fn)}
function runAnswerEffects(ctx){for(const fn of answerEffects){try{fn(ctx)}catch(e){console.warn('Answer effect failed',e)}}}
function render(){answerStartedAt=Date.now();answered=false;const item=pool[current],saved=examAnswers[current];if(examSimulator&&saved)answered=true;document.getElementById('qid').textContent=`Pytanie ${item.id}`;document.getElementById('q').textContent=clean(item.q);document.getElementById('pos').textContent=`${current+1}/${pool.length}`;document.getElementById('ok').textContent=examSimulator?'—':correct;document.getElementById('pct').textContent=examSimulator?'—':`${Math.round(correct/Math.max(1,answersLog.length)*100)||0}%`;document.getElementById('bar').style.width=`${(examSimulator?(current+1):current)/pool.length*100}%`;document.getElementById('feedback').className='feedback';document.getElementById('feedback').textContent='';document.getElementById('next').classList.add('hidden');document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'★':'☆';document.getElementById('noteText').value=state.notes[item.id]||'';const imageBox=document.getElementById('imageBox');imageBox.innerHTML='';if(item.img){const img=document.createElement('img');img.className='qimg';img.src=resolveImg(item.img);img.alt='Rysunek do pytania';img.onclick=()=>openImage(resolveImg(item.img));imageBox.appendChild(img)}const box=document.getElementById('answers');box.innerHTML='';item.a.forEach((ans,idx)=>{const b=document.createElement('button');b.className='answer';b.textContent=`${String.fromCharCode(65+idx)}. ${clean(ans)}`;if(saved&&saved.chosen===idx)b.classList.add('selected');b.onclick=()=>choose(idx);box.appendChild(b)});renderExamNavigator();window.scrollTo({top:0,behavior:'smooth'})}
function renderExamNavigator(){const nav=document.getElementById('examNavigator');if(!nav)return;if(!examSimulator){nav.innerHTML='';return}nav.innerHTML=pool.map((q,i)=>`<button aria-label="Pytanie ${i+1}${examAnswers[i]?', odpowiedziane':', bez odpowiedzi'}${examFlags.has(i)?', oznaczone':''}" class="${i===current?'current ':''}${examAnswers[i]?'done ':'unanswered '}${examFlags.has(i)?'flagged':''}" onclick="goToExamQuestion(${i})">${i+1}</button>`).join('');const f=document.getElementById('flagBtn');if(f)f.textContent=examFlags.has(current)?'🚩 Oznaczone':'🚩 Oznacz';updateExamStatus()}
function updateExamStatus(){if(!examSimulator)return;const answered=Object.keys(examAnswers).length;document.getElementById('examAnswered').textContent=answered;document.getElementById('examUnanswered').textContent=pool.length-answered;document.getElementById('examFlagged').textContent=examFlags.size}
function goToExamQuestion(i){if(!examSimulator||i<0||i>=pool.length)return;current=i;render();saveSession()}
function examPrev(){goToExamQuestion(Math.max(0,current-1))}
function examNext(){goToExamQuestion(Math.min(pool.length-1,current+1))}
function toggleExamFlag(){if(examFlags.has(current))examFlags.delete(current);else examFlags.add(current);renderExamNavigator();saveSession()}
function choose(idx){if(answered&&!examSimulator)return;const item=pool[current],buttons=[...document.querySelectorAll('.answer')],isGood=idx===item.correct;if(examSimulator){const old=examAnswers[current];if(old){correct-=old.isGood?1:0;answersLog=answersLog.filter(x=>x.index!==current)}examAnswers[current]={chosen:idx,correct:item.correct,isGood};correct+=isGood?1:0;answersLog.push({index:current,id:item.id,chosen:idx,correct:item.correct,isGood});answered=true;buttons.forEach((b,i)=>b.classList.toggle('selected',i===idx));document.getElementById('ok').textContent='—';document.getElementById('pct').textContent='—';renderExamNavigator();saveSession();return}answered=true;buttons.forEach(b=>b.disabled=true);if(isGood)correct++;const st=statFor(item.id);st.attempts++;registerStudyDay();registerAnswerToday761(1);state.xp=(state.xp||0)+(isGood?10:3);if(isGood){st.correct++;if((st.wrong||0)>0)registerWeakAnswer(st,true);
  updateSRS(st,true);state.totalCorrect=(state.totalCorrect||0)+1;state.currentStreakCorrect=(state.currentStreakCorrect||0)+1;state.bestStreakCorrect=Math.max(state.bestStreakCorrect||0,state.currentStreakCorrect)}else{st.wrong++;st.weakStreak=0;st.lastWeakSuccessAt=0;updateSRS(st,false);state.currentStreakCorrect=0}answersLog.push({id:item.id,chosen:idx,correct:item.correct,isGood});buttons[item.correct]?.classList.add('good');if(!isGood)buttons[idx]?.classList.add('bad');const fb=document.getElementById('feedback');fb.className=`feedback ${isGood?'good':'bad'}`;fb.textContent=isGood?'Dobrze. Jedziemy dalej.':`Źle. Poprawna: ${String.fromCharCode(65+item.correct)}. ${clean(item.correctText)}`;
  if((st.wrong||0)>0||!isGood)fb.textContent+=` | 🎯 Słabość: ${Math.min(WEAK_TARGET,weakProgress(st))}/${WEAK_TARGET}${weakProgress(st)>=WEAK_TARGET?' — opanowana!':(isGood&&weakProgress(st)>0&&weakProgress(st)<WEAK_TARGET?' — następna za '+weakWaitText(Math.max(0,weakNextDue(st)-Date.now())):'')}`;document.getElementById('ok').textContent=correct;document.getElementById('pct').textContent=`${Math.round(correct/(current+1)*100)}%`;document.getElementById('bar').style.width=`${(current+1)/pool.length*100}%`;document.getElementById('next').classList.remove('hidden');const elapsed=Math.max(1,Math.round((Date.now()-answerStartedAt)/1000));runAnswerEffects({item,idx,isGood,elapsed});saveState();saveSession()}
function nextQuestion(){if(!answered)return;if(examSimulator){examNext();return}current++;if(current>=pool.length)finish(true);else{saveSession();render()}}
function launchConfetti(){
  const layer=document.createElement('div');layer.className='confetti-layer';document.body.appendChild(layer);
  const chars=['🎉','✨','⭐','🏆','🎊'];
  for(let i=0;i<70;i++){const e=document.createElement('span');e.textContent=chars[i%chars.length];e.style.left=(Math.random()*100)+'vw';e.style.animationDelay=(Math.random()*.7)+'s';e.style.animationDuration=(1.8+Math.random()*1.8)+'s';e.style.fontSize=(14+Math.random()*18)+'px';layer.appendChild(e)}
  setTimeout(()=>layer.remove(),4200)
}
function finish(completed=false,skipConfirm=false){clearInterval(examTimerHandle);const wasSimulator=examSimulator;const endedAt=Date.now();const elapsedSec=wasSimulator?Math.max(0,Math.round((endedAt-(examStartedAt||endedAt))/1000)):0;if(wasSimulator){answersLog.forEach(x=>{const st=statFor(x.id);st.attempts++;if(x.isGood){st.correct++;updateSRS(st,true)}else{st.wrong++;st.weakStreak=0;st.lastWeakSuccessAt=0;updateSRS(st,false)}});registerStudyDay();registerAnswerToday761(answersLog.length);state.xp=(state.xp||0)+correct*10+(answersLog.length-correct)*3;state.totalCorrect=(state.totalCorrect||0)+correct}examSimulator=false;activeWeaknessSession=false;document.getElementById('timerStat').classList.add('hidden');const timeoutCount=answersLog.filter(x=>x.timeout).length;const answeredCount=answersLog.filter(x=>!x.timeout).length;if(!answersLog.length){backToMenu();return}localStorage.removeItem(SESSION_KEY);hideAllScreens761('result');document.getElementById('result').classList.remove('hidden');updateBottomNav761();scrollTop761();const pct=answeredCount?Math.round(correct/(wasSimulator?pool.length:answeredCount)*100):0,wrong=answersLog.filter(x=>!x.isGood&&!x.timeout),unansweredItems=wasSimulator?pool.filter((q,i)=>!examAnswers[i]):[],verdict=wasSimulator?examSimVerdict(correct,pool.length):null;document.getElementById('resultText').textContent=wasSimulator?`${correct}/${pool.length} poprawnych — ${pct}%.`:`${correct}/${answeredCount} poprawnych — ${pct}%.`;const timeText=wasSimulator?`${String(Math.floor(elapsedSec/60)).padStart(2,'0')}:${String(elapsedSec%60).padStart(2,'0')}`:'';document.getElementById('resultMeta').innerHTML=(completed?`Ukończono ${answeredCount} pytań.`:`Odpowiedziano na ${answeredCount} z ${pool.length} pytań.`)+(timeoutCount?`<div>⏱️ Timeouty: ${timeoutCount} — liczone osobno, nie jako błędy wiedzy.</div>`:'')+(wasSimulator?`<div class="${verdict.pass?'exam-pass':'exam-fail'}">${verdict.pass?'✅ EGZAMIN ZALICZONY':'❌ EGZAMIN NIEZALICZONY'} — zaliczenie od ${EXAM_SIM_PARAMS.passCorrect}/${pool.length} poprawnych (maks. ${EXAM_SIM_PARAMS.maxWrong} błędne). ${verdict.errorsLeft>=0?`Błędów: ${verdict.errors} z limitu ${EXAM_SIM_PARAMS.maxWrong} — do limitu ${verdict.errorsLeft===0?'nie zostało nic':`zostało ${verdict.errorsLeft}`}.`:`Błędów: ${verdict.errors} — o ${Math.abs(verdict.errorsLeft)} ponad limit ${EXAM_SIM_PARAMS.maxWrong}.`}</div><div class="exam-summary"><div><span class="small">Poprawne</span><b>${correct}/${pool.length}</b></div><div><span class="small">Błędne</span><b>${wrong.length}</b></div><div><span class="small">Pominięte</span><b>${unansweredItems.length}</b></div></div><div class="result-time">⏱️ Czas rozwiązania: <b>${timeText}</b> z ${EXAM_SIM_PARAMS.minutes}:00</div>`:'');state.history.unshift({date:new Date().toISOString(),mode:wasSimulator?'simulator':mode,count:wasSimulator?pool.length:answeredCount,correct,pct,completed,elapsedSec,unanswered:unansweredItems.length,timeouts:timeoutCount,pass:wasSimulator?verdict.pass:undefined});state.history=state.history.slice(0,30);saveState();
// Pierwszy kafelek Planu dnia: zalicz dopiero pełną, uruchomioną z niego sesję 8 pytań.
try{
  const raw=sessionStorage.getItem('udt_home_theory_session');
  const planSession=raw?JSON.parse(raw):null;
  if(planSession){
    const target=Math.max(1,Number(planSession.target)||8);
    const machineId=planSession.machineId;
    if(completed&&answeredCount>=target&&machineId){
      const now=new Date();now.setMinutes(now.getMinutes()-now.getTimezoneOffset());
      const day=now.toISOString().slice(0,10),key=`udt_home_plan_v621_${machineId}`;
      let plan={};try{plan=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){plan={}}
      if(plan.day!==day)plan={day,theory:false,oral:false,tech:false,games:0};
      plan.theory=true;localStorage.setItem(key,JSON.stringify(plan));
    }
    sessionStorage.removeItem('udt_home_theory_session');
  }
}catch(e){console.error('Nie udało się zapisać teorii w Planie dnia',e);sessionStorage.removeItem('udt_home_theory_session')}
if(wasSimulator&&verdict&&verdict.pass)setTimeout(launchConfetti,120);renderReview(wrong,unansweredItems);document.getElementById('retryWrongBtn').classList.toggle('hidden',wrong.length===0);window.__lastWrong=wrong.map(x=>QUESTIONS.find(q=>q.id===x.id))}

function renderReview(wrong,unansweredItems=[]){const box=document.getElementById('reviewBox');box.innerHTML='';if(!wrong.length&&!unansweredItems.length){box.innerHTML='<div class="feedback good" style="display:block">Bez błędów. No i tak ma być.</div>';return}if(wrong.length){const title=document.createElement('h2');title.textContent=`Błędne odpowiedzi (${wrong.length})`;box.appendChild(title);wrong.forEach(x=>{const q=QUESTIONS.find(z=>z.id===x.id),d=document.createElement('div');d.className='review';d.innerHTML=`<b>Pytanie ${q.id}: ${escapeHtml(clean(q.q))}</b><div class="badText">Twoja: ${letter(x.chosen)}. ${escapeHtml(clean(q.a[x.chosen]))}</div><div class="goodText">Poprawna: ${letter(q.correct)}. ${escapeHtml(clean(q.correctText))}</div>`;box.appendChild(d)})}if(unansweredItems.length){const title=document.createElement('h2');title.textContent=`Pominięte pytania (${unansweredItems.length})`;box.appendChild(title);unansweredItems.forEach(q=>{const d=document.createElement('div');d.className='review';d.innerHTML=`<b>Pytanie ${q.id}: ${escapeHtml(clean(q.q))}</b><div class="goodText">Poprawna: ${letter(q.correct)}. ${escapeHtml(clean(q.correctText))}</div>`;box.appendChild(d)})}}

function retryWrong(){const p=(window.__lastWrong||[]).filter(Boolean);if(p.length)startNew(shuffle(p))}
function backToMenu(){
  clearInterval(examTimerHandle);examSimulator=false;activeWeaknessSession=false;
  document.getElementById('timerStat')?.classList.add('hidden');
  hideAllScreens761('dashboard');
  document.getElementById('dashboard')?.classList.remove('hidden');
  updatePoolInfo();updateDashboard();checkResume();updateBottomNav761();scrollTop761();
}
function toggleFavorite(){const q=Array.isArray(pool)?pool[current]:null;if(!q||q.id==null)return;const id=q.id,i=state.favorites.indexOf(id);if(i>=0)state.favorites.splice(i,1);else state.favorites.push(id);saveState();document.getElementById('favBtn').textContent=state.favorites.includes(id)?'★':'☆'}
function saveSession(){localStorage.setItem(SESSION_KEY,JSON.stringify({poolIds:pool.map(q=>q.id),current,correct,answered,mode,answersLog,activeWeaknessSession,examSimulator,examDeadline,examStartedAt,examAnswers,examFlags:[...examFlags]}))}
function checkResume(){try{const s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');document.getElementById('resumeBtn').classList.toggle('hidden',!s||!s.poolIds?.length)}catch(e){document.getElementById('resumeBtn').classList.add('hidden')}}
function resumeSession(){try{const s=JSON.parse(localStorage.getItem(SESSION_KEY));pool=s.poolIds.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean);current=s.current||0;correct=s.correct||0;answered=false;mode=s.mode||'learn';answersLog=s.answersLog||[];activeWeaknessSession=!!s.activeWeaknessSession;examSimulator=!!s.examSimulator;examDeadline=s.examDeadline||0;examStartedAt=s.examStartedAt||Date.now();examAnswers=s.examAnswers||{};examFlags=new Set(s.examFlags||[]);showQuiz();render();startExamTimer()}catch(e){localStorage.removeItem(SESSION_KEY);backToMenu()}}
function updateDashboard(){
  const vals=QUESTIONS.map(q=>state.stats[q.id]).filter(Boolean),attempts=vals.reduce((a,x)=>a+(Number(x.attempts)||0),0),corrects=vals.reduce((a,x)=>a+(Number(x.correct)||0),0),wrong=vals.filter(x=>(Number(x.wrong)||0)>0).length,seen=vals.filter(x=>(Number(x.attempts)||0)>0).length,mastery=masteryPercent(),lv=xpLevel();
  const setText=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value};
  const setWidth=(id,value)=>{const el=document.getElementById(id);if(el)el.style.width=value};
  setText('dAccuracy',`${attempts?Math.round(corrects/attempts*100):0}%`);
  setText('dSeen',`${seen}/${QUESTIONS.length}`);
  setText('dWrong',wrong);
  setText('dStreak',`${studyStreak()} ${daysWord761(studyStreak())}`);
  setText('dMastery',`${mastery}%`);
  setWidth('masteryBar',`${mastery}%`);
  setText('dLevel',`Poziom ${lv.level}`);
  setText('dXpText',`${state.xp||0} XP • do kolejnego: ${Math.max(0,lv.end-(state.xp||0))}`);
  setWidth('xpBar',`${lv.pct}%`);
  const due=srsTodayQueue(),backlog=srsDueQuestions().length,hard=QUESTIONS.filter(q=>(state.stats[q.id]?.wrong||0)>0).sort((a,b)=>smartWeight(b)-smartWeight(a)).slice(0,3);
  setText('recommendText',due.length?`SRS na dziś: ${due.length} ${questionsWord761(due.length)}${backlog>due.length?` (zaległych razem: ${backlog})`:''}. Uruchom Inteligentne powtórki.`:srsDoneToday()>0&&backlog>0?`Dzienny limit powtórek wykonany (${srsDoneToday()}). Reszta (${backlog}) poczeka do jutra — możesz dorzucić nowe pytania.`:hard.length?`Powtórz pytania ${hard.map(q=>q.id).join(', ')} — to obecnie Twoje najsłabsze punkty.`:seen?`Dobra robota. SRS sam przypomni pytania, gdy przyjdzie pora na utrwalenie.`:'Rozwiąż pierwszą sesję, a aplikacja wskaże słabe punkty.');
}
function hardestQuestions761(limit=12){
  return QUESTIONS.filter(q=>{const x=state.stats[q.id];return x&&(Number(x.attempts)||0)>0&&(Number(x.wrong)||0)>0})
    .sort((a,b)=>{const x=state.stats[a.id],y=state.stats[b.id];return (x.correct/x.attempts)-(y.correct/y.attempts)||(y.wrong-x.wrong)||(y.attempts-x.attempts)})
    .slice(0,limit);
}
function showStats(){hideMainPanels();document.getElementById('stats').classList.remove('hidden');const vals=QUESTIONS.map(q=>state.stats[q.id]).filter(Boolean),attempts=vals.reduce((a,x)=>a+(Number(x.attempts)||0),0),corrects=vals.reduce((a,x)=>a+(Number(x.correct)||0),0);const hard=hardestQuestions761(12);let html=`<div class="row"><div class="stat"><span class="small">Łączne odpowiedzi</span><b>${attempts}</b></div><div class="stat"><span class="small">Poprawne</span><b>${corrects}</b></div><div class="stat"><span class="small">Najlepsza seria</span><b>${state.bestStreakCorrect||0}</b></div><div class="stat"><span class="small">Opanowanie</span><b>${masteryPercent()}%</b></div></div><h2 style="margin-top:18px">Najtrudniejsze pytania</h2>`;html+=hard.length?hard.map(q=>{const x=state.stats[q.id];return `<div class="history-item" onclick="openQuestionDetail(${q.id})" style="cursor:pointer"><span>Pytanie ${q.id}</span><b>${Math.round(x.correct/x.attempts*100)}% (${x.attempts} ${attemptsWord761(x.attempts)})</b></div>`}).join(''):'<p class="small">Brak danych.</p>';html+='<h2 style="margin-top:18px">Historia testów</h2>';html+=state.history.length?state.history.map(h=>`<div class="history-item"><span>${new Date(h.date).toLocaleString('pl-PL')} • ${h.mode==='exam'?'egzamin':'nauka'} • ${h.count} ${questionsWord761(h.count)}</span><b>${h.pct}%</b></div>`).join(''):'<p class="small">Brak ukończonych testów.</p>';document.getElementById('statsBody').innerHTML=html}
function hideMainPanels(){hideAllScreens761();updateBottomNav761();scrollTop761()}
function hideStats(){backToMenu()}
// 7.9.1: zapis notatki nie może wywalać aplikacji, gdy nie ma bieżącego pytania
// (po zakończeniu sesji current wychodzi poza pulę, a Ustawienia i Synchronizacja
// wołają zapis automatycznie). silent=true dla autozapisu: bez alertu, tylko przy zmianie.
function saveCurrentNote(silent){const q=Array.isArray(pool)?pool[current]:null,el=document.getElementById('noteText');if(!q||q.id==null||!el)return;state.notes=state.notes||{};const t=el.value.trim(),prev=state.notes[q.id]||'';if(t===prev){if(!silent)alert(t?'Notatka zapisana.':'Brak notatki do usunięcia.');return}if(t)state.notes[q.id]=t;else delete state.notes[q.id];saveState();if(!silent)alert(t?'Notatka zapisana.':'Notatka usunięta.')}
function questionStatus(q){const x=state.stats[q.id];if(!x||!x.attempts)return 'unseen';const r=x.correct/x.attempts;if(x.attempts>=3&&r>=.8)return 'mastered';if(r<.5||x.wrong>=3)return 'hard';return 'learning'}
function showQuestionBrowser(){hideMainPanels();document.getElementById('browser').classList.remove('hidden');renderQuestionBrowser()}
// 7.6.3: lista bazy bez ucinania do 300 — porcje z przyciskami „Pokaż więcej” /
// „Pokaż wszystkie” (enhancements.js nadpisuje tę funkcję wersją z cache wyszukiwania).
let browserLimit763=100,browserKey763='';
function renderQuestionBrowser(more){const inp=document.getElementById('questionSearch'),sel=document.getElementById('questionStatus');if(!inp||!sel)return;const term=clean(inp.value).toLowerCase(),status=sel.value,key=status+'|'+term;if(key!==browserKey763){browserKey763=key;browserLimit763=100}if(more==='all')browserLimit763=Infinity;else if(more)browserLimit763+=200;let list=QUESTIONS.filter(q=>!term||String(q.id).includes(term)||clean(q.q).toLowerCase().includes(term));if(status==='notes')list=list.filter(q=>state.notes[q.id]);else if(status==='favorites')list=list.filter(q=>state.favorites.includes(q.id));else if(status!=='all')list=list.filter(q=>questionStatus(q)===status);const shown=Math.min(browserLimit763,list.length);const rows=list.slice(0,shown).map(q=>{const st=questionStatus(q),x=state.stats[q.id],score=x&&(Number(x.attempts)||0)>0?`${Math.round(x.correct/x.attempts*100)}%`:'—';return `<div class="q-row" onclick="openQuestionDetail(${q.id})"><span class="q-dot ${st}"></span><div class="q-preview"><b>${state.favorites.includes(q.id)?'★ ':''}Pytanie ${q.id}${state.notes[q.id]?' 📝':''}</b><span>${escapeHtml(clean(q.q))}</span></div><b>${score}</b></div>`}).join('');let foot='';if(!list.length)foot='<p class="small">Brak pytań dla tego wyszukiwania i statusu.</p>';else if(shown<list.length)foot=`<p class="small">Pokazano ${shown} z ${list.length} wyników.</p><div class="row"><button class="secondary" onclick="renderQuestionBrowser(true)">Pokaż więcej (zostało ${list.length-shown})</button><button class="secondary" onclick="renderQuestionBrowser('all')">Pokaż wszystkie ${list.length}</button></div>`;else foot=`<p class="small">Pokazano wszystkie ${list.length} wyników.</p>`;document.getElementById('questionList').innerHTML=rows+foot}
function openQuestionDetail(id){
  const q=QUESTIONS.find(x=>x.id===id);if(!q)return;
  hideMainPanels();
  const x=state.stats[id],note=state.notes[id]||'';
  const attempts=Number(x?.attempts)||0;
  let html=`<div class="toolbar"><h1>Pytanie ${id}</h1><button class="secondary" onclick="showQuestionBrowser()">Wróć</button></div><div class="question">${escapeHtml(clean(q.q))}</div>`;
  if(q.img)html+=`<img class="qimg" src="${resolveImg(q.img)}" onclick="openImage(this.src)">`;
  // 7.6.1: podgląd nie zdradza poprawnej odpowiedzi i nie liczy się do postępu.
  html+=q.a.map((a,i)=>`<div class="detail-answer" data-detail-answer="${i}"><b>${letter(i)}.</b> ${escapeHtml(clean(a))}<span class="detail-correct-mark hidden"> ✓ poprawna</span></div>`).join('');
  html+=`<div class="row" style="margin-top:10px"><button class="secondary" id="revealDetailBtn" onclick="revealDetailAnswer(${id})">👁️ Pokaż poprawną odpowiedź</button></div>`;
  html+=`<p class="small">Statystyka: ${attempts?`${x.correct}/${attempts} poprawnych • ${x.wrong} ${errorsWord761(x.wrong)}`:'jeszcze nieprzerobione — sam podgląd nie liczy się do postępu'}</p><div class="note-box"><b>📝 Notatka</b><textarea id="detailNote">${escapeHtml(note)}</textarea><div class="row" style="margin-top:8px"><button onclick="saveDetailNote(${id})">Zapisz notatkę</button><button class="secondary" onclick="startSingleQuestion(${id})">Rozwiąż to pytanie</button></div></div>`;
  document.getElementById('questionDetail').innerHTML=html;
  document.getElementById('questionDetail').classList.remove('hidden');
  updateBottomNav761();scrollTop761();
}
function revealDetailAnswer(id){
  const q=QUESTIONS.find(x=>x.id===id);if(!q)return;
  document.querySelectorAll('[data-detail-answer]').forEach(el=>{
    const i=Number(el.dataset.detailAnswer);
    if(i===q.correct){el.classList.add('goodText');el.querySelector('.detail-correct-mark')?.classList.remove('hidden')}
  });
  document.getElementById('revealDetailBtn')?.classList.add('hidden');
}
function saveDetailNote(id){const t=document.getElementById('detailNote').value.trim();if(t)state.notes[id]=t;else delete state.notes[id];saveState();openQuestionDetail(id)}
function startSingleQuestion(id){document.getElementById('mode').value='learn';startNew([QUESTIONS.find(q=>q.id===id)])}
const ACHIEVEMENTS=[
{id:'first',e:'🎬',n:'Pierwszy krok',d:'Udziel pierwszej odpowiedzi',ok:()=>Object.values(state.stats).some(x=>x.attempts)},
{id:'hundred',e:'💯',n:'Setka',d:'Udziel 100 poprawnych odpowiedzi',ok:()=>state.totalCorrect>=100},
{id:'fivehundred',e:'🚜',n:'Ciężki sprzęt',d:'Udziel 500 poprawnych odpowiedzi',ok:()=>state.totalCorrect>=500},
{id:'streak100',e:'🥇',n:'Bez pudła',d:'100 poprawnych odpowiedzi z rzędu',ok:()=>state.bestStreakCorrect>=100},
{id:'images',e:'🏗️',n:'Mistrz ilustracji',d:'Opanuj 100 pytań z ilustracjami',ok:()=>QUESTIONS.filter(q=>q.img&&masteryFor(q)===1).length>=100},
{id:'exams',e:'🎯',n:'Egzaminator',d:'Zdaj 10 egzaminów wynikiem co najmniej 75%',ok:()=>state.history.filter(h=>h.mode==='exam'&&h.pct>=75).length>=10},
{id:'week',e:'🔥',n:'Tydzień nauki',d:'Ucz się 7 dni z rzędu',ok:()=>studyStreak()>=7},
{id:'quarter',e:'📚',n:'Ćwierć bazy',d:'Opanuj 25% całej bazy',ok:()=>masteryPercent()>=25},
{id:'half',e:'🧠',n:'Połowa drogi',d:'Opanuj 50% całej bazy',ok:()=>masteryPercent()>=50},
{id:'srs30',e:'🧠',n:'Pamięć długoterminowa',d:'Doprowadź 30 pytań do poziomu SRS 4+',ok:()=>Object.values(state.stats).filter(x=>(x.srsLevel||0)>=4).length>=30},
{id:'master',e:'👑',n:'Operator kompletny',d:'Opanuj 90% całej bazy — moduł otrzyma puchar',ok:()=>masteryPercent()>=90}
];
function showAchievements(){hideMainPanels();document.getElementById('achievements').classList.remove('hidden');const unlocked=ACHIEVEMENTS.filter(a=>a.ok()).length;document.getElementById('achievementSummary').textContent=`Odblokowane: ${unlocked}/${ACHIEVEMENTS.length}`;document.getElementById('badgeGrid').innerHTML=ACHIEVEMENTS.map(a=>`<div class="badge ${a.ok()?'unlocked':''}"><span class="emoji">${a.ok()?a.e:'🔒'}</span><b>${a.n}</b><span class="small">${a.d}</span></div>`).join('')}
function exportData(){const payload={machine:activeMachine,machineName:MACHINE_META[activeMachine].name,exportedAt:new Date().toISOString(),state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`udt-${activeMachine}-postepy.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const x=JSON.parse(r.result),payload=x.state?x.state:x;if(x.machine&&x.machine!==activeMachine){alert(`Ten plik należy do modułu: ${x.machineName||x.machine}. Najpierw przełącz moduł.`);return}if(!payload.stats||!Array.isArray(payload.favorites))throw 0;state=migrateLegacySRS({...defaultState(),...payload});saveState();applyTheme();alert('Postępy zaimportowane.')}catch(e){alert('Nieprawidłowy plik postępów.')}};r.readAsText(f);ev.target.value=''}
function resetProgress(){if(confirm('Na pewno usunąć wszystkie statystyki, historię i ulubione?')){state=defaultState();saveState();localStorage.removeItem(SESSION_KEY);hideStats()}}

let __lastDiagnosticText='';
function showRuntimeError(message,source,line,col,error){
 const box=document.getElementById('runtimeError');if(!box)return;
 const details=[String(message||'Nieznany błąd'),source?`Plik: ${source}`:'',line?`Linia: ${line}:${col||0}`:'',error&&error.stack?error.stack:''].filter(Boolean).join('\n');
 box.textContent='⚠️ Wykryto błąd aplikacji\n'+details;box.classList.add('show');
}
window.addEventListener('error',e=>showRuntimeError(e.message,e.filename,e.lineno,e.colno,e.error));
window.addEventListener('unhandledrejection',e=>showRuntimeError('Nieobsłużony błąd Promise: '+(e.reason?.message||e.reason||'brak szczegółów'),'','','',e.reason));
function diagnosticChecks(){
 const ids=['setup','dashboard','quiz','result','stats','browser','achievements','source','mode','count','homeReadiness','homeReadyValue','homeContinueBtn','homePlanList','homePlanBar','q','answers','next','timerStat','examTimer','examNavigator','flagBtn'];
 const funcs=['startNew','render','choose','nextQuestion','finish','backToMenu','showStats','showQuestionBrowser','showAchievements','exportData','importData','startExamSimulator','startDailyChallenge','startWeaknessTraining','goToExamQuestion','toggleExamFlag'];
 const checks=[
  ['Baza pytań',Array.isArray(QUESTIONS)&&QUESTIONS.length===MACHINE_META[activeMachine].questions.length,Array.isArray(QUESTIONS)?`${QUESTIONS.length} pytań (${MACHINE_META[activeMachine].short})`:'brak tablicy'],
  ['Identyfikatory pytań',Array.isArray(QUESTIONS)&&new Set(QUESTIONS.map(q=>q.id)).size===QUESTIONS.length,'brak duplikatów ID'],
  ['Poprawne odpowiedzi',Array.isArray(QUESTIONS)&&QUESTIONS.every(q=>Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.a.length),'indeksy odpowiedzi'],
  ['Elementy interfejsu',ids.every(id=>document.getElementById(id)),ids.filter(id=>!document.getElementById(id)).join(', ')||'komplet'],
  ['Funkcje silnika',funcs.every(n=>typeof window[n]==='function'),funcs.filter(n=>typeof window[n]!=='function').join(', ')||'komplet'],
  ['Pamięć lokalna',(()=>{try{const k='__udt_test__';localStorage.setItem(k,'1');localStorage.removeItem(k);return true}catch(e){return false}})(),'localStorage'],
  ['Obrazki w bazie',QUESTIONS.filter(q=>q.img).length===MACHINE_META[activeMachine].images,`${QUESTIONS.filter(q=>q.img).length} / ${MACHINE_META[activeMachine].images} ilustracji`],
  ['Spójność wersji',(()=>{const v=(typeof UDT_VERSION!=='undefined'?UDT_VERSION:'');return !!v&&document.title.includes(v)&&document.querySelector('h1')?.textContent.includes(v)&&document.querySelector('.footer')?.textContent.includes(v)})(),'tytuł, nagłówek i stopka']
 ];
 return checks;
}
function runDiagnostics(){
 const checks=diagnosticChecks();
 const body=document.getElementById('diagnosticsBody');
 body.innerHTML=checks.map(([name,ok,detail])=>`<div class="diag-item"><span><b>${escapeHtml(name)}</b><br><span class="small">${escapeHtml(String(detail))}</span></span><span class="${ok?'diag-ok':'diag-bad'}">${ok?'OK':'BŁĄD'}</span></div>`).join('');
 const passed=checks.filter(x=>x[1]).length;
 __lastDiagnosticText=`UDT Trainer ${typeof UDT_VERSION!=='undefined'?UDT_VERSION:''} — diagnostyka\n${checks.map(([n,o,d])=>`${o?'OK':'BŁĄD'} | ${n} | ${d}`).join('\n')}\nWynik: ${passed}/${checks.length}`;
}
function showDiagnostics(){hideMainPanels();document.getElementById('diagnostics').classList.remove('hidden');runDiagnostics()}
async function copyDiagnostics(){
 if(!__lastDiagnosticText)runDiagnostics();
 try{await navigator.clipboard.writeText(__lastDiagnosticText);alert('Wynik diagnostyki skopiowany.')}catch(e){prompt('Skopiuj wynik:',__lastDiagnosticText)}
}
function toggleTheme(){state.theme=state.theme==='light'?'dark':'light';saveState();applyTheme()}
function applyTheme(){document.documentElement.classList.toggle('light',state.theme==='light');document.getElementById('themeBtn').textContent=state.theme==='light'?'🌙':'☀️'}
function openImage(src){document.getElementById('modalImg').src=src;document.getElementById('imageModal').classList.remove('hidden')}
function closeImage(){document.getElementById('imageModal').classList.add('hidden')}
function letter(i){return i>=0?String.fromCharCode(65+i):'—'}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
document.getElementById('source').addEventListener('change',()=>{document.querySelectorAll('.rangeField').forEach(e=>e.classList.toggle('hidden',document.getElementById('source').value!=='range'));updatePoolInfo()});['rangeFrom','rangeTo'].forEach(id=>document.getElementById(id).addEventListener('input',updatePoolInfo));
applyTheme();updateDashboard();updatePoolInfo();checkResume();


window.addEventListener('popstate',ev=>{
  const view=ev.state?.udtView;
  if(view==='modules'){showMachinePicker(false);return}
  if(view==='module'&&MACHINE_META[ev.state.machine]){enterMachine(ev.state.machine,false);return}
});
window.addEventListener('DOMContentLoaded',()=>{
  updateMachineUI();updateDashboard();updatePoolInfo();
  // Bazowy wpis historii to ekran wyboru modułu. Dzięki temu systemowe „Wstecz”
  // z Koparek/Żurawi wraca do głównego wyboru zamiast zamykać stronę.
  history.replaceState({udtView:'modules'},'',location.href);
  if(HAD_ACTIVE_MACHINE){
    hideMachinePicker();backToMenu();history.pushState({udtView:'module',machine:activeMachine},'');
  }else showMachinePicker(false);
});

