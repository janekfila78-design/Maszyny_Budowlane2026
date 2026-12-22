/* UDT Trainer 7.9.0 — ULTRA: ostatnia warstwa „wszystkie pomysły naraz”.
   Zasada jak super/mega: nie zmienia pytań, kluczy ani modelu SRS.
   Nowe dane: state.ultra (bieżący moduł) + osobne klucze kopii/prefs. */
(function(){
'use strict';
const ULTRA_VERSION='7.9.0';
let numDrill=null, tfDrill=null, checkState=null, clozeCard=null;

function ultra(){
  if(!state.ultra||typeof state.ultra!=='object')state.ultra={};
  const u=state.ultra;
  u.reports=Array.isArray(u.reports)?u.reports:[];
  u.checkLog=Array.isArray(u.checkLog)?u.checkLog:[];
  u.otcSimLog=Array.isArray(u.otcSimLog)?u.otcSimLog:[];
  u.numStats=u.numStats||{n:0,ok:0,best:0};
  u.tfStats=u.tfStats||{n:0,ok:0,best:0};
  u.prefs=Object.assign({secondChance:false,fuzz:false,weeklyGoal:5,announce:true},u.prefs||{});
  return u;
}
function esc(x){return typeof escapeHtml==='function'?escapeHtml(String(x??'')):String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function pct(a,b){return b?Math.round(a/b*100):0}
function toast(msg){
  let t=document.getElementById('superToast');
  if(!t){t=document.createElement('div');t.id='superToast';t.className='super-toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3000);
}
function saveUltra(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){toast('⚠️ Nie udało się zapisać — pamięć przeglądarki może być pełna. Zrób kopię w ULTRA → Dane.')}}
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain;charset=utf-8'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200);
}
function deptOf(q){return typeof mentorCategory==='function'?mentorCategory(q.q):'Inne'}
function correctText(q){return clean(q.correctText||q.a[q.correct]||'')}
function statsOf(q){return state.stats[q.id]||{}}
function norm(s){return clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l')}
function announce(msg){
  if(!ultra().prefs.announce)return;
  let el=document.getElementById('ultraLive');
  if(!el){el=document.createElement('div');el.id='ultraLive';el.className='sr-only';el.setAttribute('aria-live','polite');document.body.appendChild(el)}
  el.textContent='';setTimeout(()=>{el.textContent=msg},30);
}
function smartPool(n,filter){
  let list=QUESTIONS.filter(filter||(()=>true));
  list.sort((a,b)=>(typeof smartWeight==='function'?smartWeight(b)-smartWeight(a):Math.random()-.5));
  return shuffle(list.slice(0,Math.max(n*2,n))).slice(0,n);
}
function startPool(pool,label){
  if(!pool.length){toast('Ta pula jest pusta — najpierw przerób kilka pytań.');return}
  document.getElementById('mode').value='learn';examSimulator=false;activeWeaknessSession=false;
  hideUltra();startNew(pool);toast(label+': '+pool.length+' pytań');
}
/* przeplatanie działów: round-robin zamiast bloków jednego tematu */
function interleave(list){
  const by={};list.forEach(q=>{(by[deptOf(q)]=by[deptOf(q)]||[]).push(q)});
  const groups=Object.values(by),out=[];
  let added=true;
  while(added){added=false;for(const g of groups){if(g.length){out.push(g.shift());added=true}}}
  return out;
}

/* ---------- klasyfikacja przyczyn błędów ---------- */
function trapKind(q){
  const all=norm(q.q+' '+correctText(q));
  if(/\d/.test(all))return 'liczby';
  if(/\bnie\b|nigdy|zawsze|tylko|zabron|niedopuszczaln/.test(all))return 'negacje';
  if(/wszystkie|zadna|odpowiedzi [a-d]/.test(norm(correctText(q))))return 'zlozone';
  if(/operator|konserwator|inspektor|hakowy|sygnalist|kierownik/.test(all))return 'role';
  if(/instrukcj|dziennik|protokol|decyzj|zaswiadczeni|ksieg/.test(all))return 'dokumenty';
  if(q.img)return 'rysunki';
  return 'inne';
}
const TRAP_LABELS={liczby:'🔢 Liczby i wartości',negacje:'🚫 Negacje i słowa graniczne',zlozone:'🧩 Odpowiedzi złożone',role:'👤 Kto to robi (role)',dokumenty:'📋 Dokumenty',rysunki:'🖼️ Rysunki i diagramy',inne:'📦 Pozostałe'};
function leeches(){return QUESTIONS.filter(q=>{const s=statsOf(q);return (s.wrong||0)>=4&&s.attempts&&s.correct/s.attempts<.6})}
function errorCauses(){
  const map={};
  QUESTIONS.forEach(q=>{const s=statsOf(q);if(!s.wrong)return;const k=trapKind(q);
    map[k]=map[k]||{kind:k,questions:0,wrong:0};map[k].questions++;map[k].wrong+=s.wrong;});
  return Object.values(map).sort((a,b)=>b.wrong-a.wrong);
}
window.ultraSession=function(kind){
  if(kind==='leeches'){
    const list=leeches().sort((a,b)=>(statsOf(b).wrong||0)-(statsOf(a).wrong||0)).slice(0,15);
    if(!list.length){toast('Brak pijawek: żadne pytanie nie ma 4+ błędów przy skuteczności poniżej 60%. Dobra robota.');return}
    startPool(list,'Rozbrajanie pijawek — czytaj wyjaśnienie i dopisz notatkę');
  }
  else if(kind==='interleave')startPool(interleave(smartPool(30)),'Miks przeplatany działami');
  else if(kind==='traps')startPool(smartPool(20,q=>['negacje','zlozone'].includes(trapKind(q))),'Pułapki językowe: negacje i komplety');
  else if(kind.startsWith('cause:')){
    const k=kind.slice(6);
    startPool(smartPool(20,q=>trapKind(q)===k&&(statsOf(q).wrong||0)>0),'Przyczyna błędów: '+(TRAP_LABELS[k]||k));
  }
  else if(kind==='due20')startPool(smartPool(20,q=>{const s=statsOf(q);return s.attempts&&(!s.due||s.due<=Date.now())}),'Zaległe SRS — porcja 20');
};

/* ---------- sprint liczb z głowy (wpisywanie wartości) ---------- */
function numericFacts(){
  return QUESTIONS.filter(q=>{
    const c=correctText(q);
    return /\d/.test(c)&&c.length<=60&&!/wszystkie|odpowiedzi/i.test(c);
  });
}
window.ultraNumStart=function(){
  const facts=shuffle(numericFacts()).slice(0,15);
  if(facts.length<5){toast('Za mało pytań z krótką liczbową odpowiedzią w tym module.');return}
  numDrill={list:facts,idx:0,ok:0,startedAt:Date.now(),revealed:false};
  renderNumDrill();
};
function renderNumDrill(){
  const box=document.getElementById('ultraNum');if(!box||!numDrill)return;
  const d=numDrill;
  if(d.idx>=d.list.length){
    const sec=Math.round((Date.now()-d.startedAt)/1000),u=ultra();
    u.numStats.n+=d.list.length;u.numStats.ok+=d.ok;u.numStats.best=Math.max(u.numStats.best,d.ok);saveUltra();
    box.innerHTML=`<div class="feedback ${d.ok>=11?'good':''}" style="display:block">🔢 Sprint liczb: <b>${d.ok}/${d.list.length}</b> w ${sec} s. ${d.ok>=11?'Poziom egzaminacyjny.':'Powtórz ściągę liczb w Mega PRO i spróbuj jeszcze raz.'}</div><button onclick="ultraNumStart()">Jeszcze raz</button>`;
    announce('Sprint liczb zakończony: '+d.ok+' na '+d.list.length);return;
  }
  const q=d.list[d.idx];
  box.innerHTML=`<div class="super-flash-card"><div class="small">Liczba ${d.idx+1}/${d.list.length} • pytanie ${q.id} • ${esc(deptOf(q))} • wynik ${d.ok}</div>
    <h3>${esc(clean(q.q))}</h3>
    <p class="small">Wpisz wartość z głowy (liczbę i jednostkę, np. 120° albo 15 m). Bez ABC.</p>
    <div class="row"><input id="ultraNumInput" inputmode="decimal" placeholder="Twoja wartość" style="flex:1;min-width:160px" onkeydown="if(event.key==='Enter')ultraNumCheck()">
    <button onclick="ultraNumCheck()">Sprawdź</button><button class="secondary" onclick="ultraNumReveal()">Nie wiem</button></div>
    <div id="ultraNumFeedback"></div></div>`;
  document.getElementById('ultraNumInput')?.focus();
}
function numValue(s){
  const m=String(s).replace(',','.').match(/-?\d+(?:\.\d+)?/);
  return m?parseFloat(m[0]):null;
}
window.ultraNumCheck=function(){
  if(!numDrill||numDrill.revealed)return;
  const q=numDrill.list[numDrill.idx],input=document.getElementById('ultraNumInput')?.value||'';
  const want=numValue(correctText(q)),got=numValue(input);
  const ok=got!==null&&want!==null&&Math.abs(got-want)<Math.max(.01,Math.abs(want)*.02);
  numDrill.revealed=true;if(ok)numDrill.ok++;
  const fb=document.getElementById('ultraNumFeedback');
  if(fb)fb.innerHTML=`<div class="feedback ${ok?'good':'bad'}" style="display:block">${ok?'✅ Tak jest.':'❌ Nie.'} Poprawna odpowiedź: <b>${esc(correctText(q))}</b></div><button onclick="ultraNumNext()">Dalej</button>`;
  announce(ok?'Poprawnie':'Błąd. Poprawna odpowiedź: '+correctText(q));
};
window.ultraNumReveal=function(){
  if(!numDrill||numDrill.revealed)return;numDrill.revealed=true;
  const q=numDrill.list[numDrill.idx],fb=document.getElementById('ultraNumFeedback');
  if(fb)fb.innerHTML=`<div class="feedback" style="display:block">Poprawna odpowiedź: <b>${esc(correctText(q))}</b>. Powiedz ją na głos 2 razy, potem dalej.</div><button onclick="ultraNumNext()">Dalej</button>`;
};
window.ultraNumNext=function(){if(!numDrill)return;numDrill.idx++;numDrill.revealed=false;renderNumDrill()};

/* ---------- sprint prawda/fałsz na pułapkach ---------- */
window.ultraTfStart=function(){
  const wrong=QUESTIONS.filter(q=>(statsOf(q).wrong||0)>0);
  const base=wrong.length>=8?wrong:QUESTIONS;
  tfDrill={list:shuffle([...base]).slice(0,15).map(q=>{
    const truth=Math.random()<.5;
    const wrongAnswers=q.a.map((a,i)=>i).filter(i=>i!==q.correct);
    const shown=truth?q.correct:wrongAnswers[Math.floor(Math.random()*wrongAnswers.length)];
    return {q,shown,truth};
  }),idx:0,ok:0,startedAt:Date.now(),revealed:false};
  renderTf();
};
function renderTf(){
  const box=document.getElementById('ultraTf');if(!box||!tfDrill)return;
  const d=tfDrill;
  if(d.idx>=d.list.length){
    const sec=Math.round((Date.now()-d.startedAt)/1000),u=ultra();
    u.tfStats.n+=d.list.length;u.tfStats.ok+=d.ok;u.tfStats.best=Math.max(u.tfStats.best,d.ok);saveUltra();
    box.innerHTML=`<div class="feedback ${d.ok>=12?'good':''}" style="display:block">⚡ Prawda/fałsz: <b>${d.ok}/${d.list.length}</b> w ${sec} s.</div><button onclick="ultraTfStart()">Jeszcze raz</button>`;
    return;
  }
  const item=d.list[d.idx];
  box.innerHTML=`<div class="super-flash-card"><div class="small">Prawda/fałsz ${d.idx+1}/${d.list.length} • pytanie ${item.q.id} • wynik ${d.ok}</div>
    <h3>${esc(clean(item.q.q))}</h3>
    <p>Proponowana odpowiedź: <b>${esc(clean(item.q.a[item.shown]))}</b></p>
    <div class="row"><button onclick="ultraTfAnswer(true)">✅ To prawda</button><button class="secondary" onclick="ultraTfAnswer(false)">❌ To fałsz</button></div>
    <div id="ultraTfFeedback"></div></div>`;
}
window.ultraTfAnswer=function(said){
  if(!tfDrill||tfDrill.revealed)return;
  const item=tfDrill.list[tfDrill.idx],ok=said===item.truth;
  tfDrill.revealed=true;if(ok)tfDrill.ok++;
  const fb=document.getElementById('ultraTfFeedback');
  if(fb)fb.innerHTML=`<div class="feedback ${ok?'good':'bad'}" style="display:block">${ok?'✅ Dobrze.':'❌ Źle.'} Poprawna odpowiedź: <b>${esc(correctText(item.q))}</b></div><button onclick="ultraTfNext()">Dalej</button>`;
};
window.ultraTfNext=function(){if(!tfDrill)return;tfDrill.idx++;tfDrill.revealed=false;renderTf()};

/* ---------- checklista obsługi codziennej + usterki ---------- */
const CHECKLISTS={
  cranes:{title:'🏗️ Checklista żurawia — obsługa codzienna',steps:[
    ['Dokumentacja','Ważna decyzja zezwalająca na eksploatację, protokół badania, instrukcja, dziennik konserwacji — terminy i zgodność z tabliczką.'],
    ['Posadowienie i torowisko','Torowisko/podłoże, podpory, balast i przeciwwaga zgodne z konfiguracją, kleszcze wiatrowe zwolnione przed pracą.'],
    ['Konstrukcja','Wysięgnik, wieża, połączenia śrubowe/sworznie, brak pęknięć, odkształceń i korozji wyłączającej z pracy.'],
    ['Liny i cięgna','Cięgno nośne i wodzące: zerwane druty, zgniecenia, korozja, prawidłowe nawijanie na bęben, mocowania.'],
    ['Hak i zblocze','Zapadka haka wraca sama, gardziel bez nadmiernego zużycia, zblocze i krążki obracają się swobodnie.'],
    ['Zabezpieczenia','Ogranicznik obciążenia/momentu, łączniki krańcowe (góra haka, wodzak, obrót), blokada zerowa, STOP, antykolizja.'],
    ['Sterowanie','Dźwignie samopowrotne do zera, oznaczenia kierunków, sygnalizacja dźwiękowa, oświetlenie.'],
    ['Próby ruchów bez ładunku','Podnoszenie, wodzenie, obrót i jazda — płynnie, hamulce trzymają, brak niepokojących dźwięków.'],
    ['Strefa pracy','Wiatr w granicach instrukcji, brak osób w strefie niebezpiecznej, łączność z hakowym/sygnalistą ustalona.'],
    ['Po pracy','Ładunek opuszczony, hak w położeniu bezpiecznym, żuraw w pozycji wolnowiatrowej, kleszcze założone, wpisy w dzienniku.']],
    faults:[
    ['Zapadka haka nie wraca do położenia zamkniętego.','STOP — żuraw niesprawny. Nie podnoś ładunków, zgłoś konserwatorowi, wpis do dziennika konserwacji.'],
    ['Na linie nośnej widzisz kilka zerwanych drutów w jednym miejscu.','STOP — kryteria zużycia z instrukcji decydują o wymianie cięgna. Nie pracuj „jeszcze dziś”, zgłoś i wpisz usterkę.'],
    ['Ogranicznik obciążenia nie reaguje przy próbie.','STOP — zabezpieczenie niesprawne = zakaz pracy do usunięcia usterki przez konserwatora.'],
    ['Wiatr rośnie powyżej wartości z instrukcji, a ładunek ma dużą powierzchnię.','Przerwij pracę, opuść ładunek, ustaw żuraw w pozycji wolnowiatrowej. Granica z instrukcji, nie „na oko”.'],
    ['W dzienniku konserwacji jest wpis o usterce bez potwierdzenia usunięcia.','Nie uruchamiaj żurawia do wyjaśnienia z konserwatorem/przełożonym. Dokumentacja jest częścią obsługi.']]},
  excavators:{title:'🚜 Checklista koparki — obsługa codzienna',steps:[
    ['Dokumentacja i instrukcja','Instrukcja obsługi dostępna, znasz ograniczenia maszyny i osprzętu.'],
    ['Poziomy płynów','Olej silnikowy, płyn chłodniczy, olej hydrauliczny, paliwo — na równym podłożu, zgodnie z instrukcją.'],
    ['Wycieki','Silnik, hydraulika, przewody i siłowniki suche; wycieku nie szukaj dłonią.'],
    ['Osprzęt i sworznie','Wysięgnik, ramię, łyżka, szybkozłącze zablokowane, sworznie zabezpieczone i nasmarowane.'],
    ['Podwozie','Gąsienice/opony, napięcie, uszkodzenia, luzy.'],
    ['Kabina i bezpieczeństwo','ROPS/FOPS bez uszkodzeń, pas, lusterka/kamera, sygnał cofania, gaśnica.'],
    ['Próba funkcji','Powolne ruchy osprzętu i jazdy, hamulce, brak niepokojących dźwięków.'],
    ['Strefa pracy','Wykop, klin odłamu, linie napowietrzne, osoby postronne poza strefą.'],
    ['Po pracy','Osprzęt opuszczony na grunt, silnik wyłączony, maszyna zabezpieczona, usterki zgłoszone.']],
    faults:[
    ['Szybkozłącze nie blokuje łyżki pewnie.','STOP — nie pracuj z osprzętem, który może się rozłączyć. Zabezpiecz maszynę i zgłoś usterkę.'],
    ['Wyciek oleju hydraulicznego pod ciśnieniem.','Wyłącz silnik, odciąż układ, nie szukaj wycieku dłonią — strumień pod ciśnieniem przebija skórę.'],
    ['Poziom oleju hydraulicznego poniżej minimum.','Nie pracuj „na sucho”: uzupełnij właściwym olejem wg instrukcji albo zgłoś, jeśli przyczyna jest niejasna.']]},
  backhoes:{title:'🚜 Checklista koparkoładowarki — obsługa codzienna',steps:[
    ['Dokumentacja i instrukcja','Instrukcja dostępna, znasz ograniczenia koparki i ładowarki.'],
    ['Poziomy płynów','Olej silnikowy, chłodniczy, hydrauliczny, paliwo.'],
    ['Wycieki i przewody','Silnik, hydraulika, siłowniki, przewody bez uszkodzeń i wycieków.'],
    ['Osprzęt','Łyżki, sworznie, zabezpieczenia, szybkozłącze, podpory stabilizujące.'],
    ['Opony i hamulce','Ciśnienie, uszkodzenia, hamulec zasadniczy i postojowy.'],
    ['Kabina i bezpieczeństwo','ROPS/FOPS, pas, lusterka, oświetlenie, sygnał cofania, gaśnica.'],
    ['Próba funkcji','Ruchy koparki i ładowarki, jazda, skręt — powoli, bez obciążenia.'],
    ['Strefa pracy','Wykop i klin odłamu, linie napowietrzne, ruch pieszych i pojazdów.'],
    ['Po pracy','Osprzęt opuszczony, podpory złożone, maszyna zabezpieczona, usterki zgłoszone.']],
    faults:[
    ['Podpora stabilizująca opada pod obciążeniem.','STOP — nieszczelność układu. Nie kop „na trzech punktach”, zgłoś usterkę.'],
    ['Hamulec postojowy nie trzyma na pochyłości.','Nie zostawiaj maszyny na stoku, zabezpiecz klinami i zgłoś.'],
    ['Pęknięty przewód hydrauliczny.','Wyłącz silnik, odciąż układ, nie dotykaj strumienia oleju.']]},
  loaders:{title:'🚜 Checklista ładowarki — obsługa codzienna',steps:[
    ['Dokumentacja i instrukcja','Instrukcja dostępna, znasz udźwig i ograniczenia osprzętu.'],
    ['Poziomy płynów','Olej silnikowy, chłodniczy, hydrauliczny, paliwo.'],
    ['Wycieki i przewody','Silnik, hydraulika, siłowniki, przegub ramy.'],
    ['Osprzęt','Łyżka/widły, sworznie, zabezpieczenia, szybkozłącze zablokowane.'],
    ['Opony i hamulce','Ciśnienie, uszkodzenia, hamulce, blokada przegubu do transportu/obsługi.'],
    ['Kabina i bezpieczeństwo','ROPS/FOPS, pas, lusterka/kamera, sygnał cofania, gaśnica.'],
    ['Próba funkcji','Podnoszenie, przechył, skręt przegubowy, jazda — powoli, bez ładunku.'],
    ['Strefa pracy','Widoczność, piesi, krawędzie wykopów i hałd, linie napowietrzne.'],
    ['Po pracy','Osprzęt opuszczony na grunt, maszyna zabezpieczona, usterki zgłoszone.']],
    faults:[
    ['Szybkozłącze nie potwierdza zablokowania osprzętu.','STOP — nie podnoś ładunku. Osprzęt może spaść.'],
    ['Ładowarka „pływa” na skręcie przegubowym.','Zwolnij, opuść ładunek, zgłoś usterkę układu kierowniczego/hydrauliki.'],
    ['Wyciek z siłownika podnoszenia.','Opuść osprzęt, wyłącz silnik, nie wchodź pod podniesiony wysięgnik bez podpory.']]}
};
window.ultraCheckStart=function(withFault){
  const c=CHECKLISTS[activeMachine]||CHECKLISTS.cranes;
  checkState={steps:c.steps.map(()=>false),fault:withFault?c.faults[Math.floor(Math.random()*c.faults.length)]:null,faultShown:false,startedAt:Date.now()};
  renderChecklist();
};
function renderChecklist(){
  const box=document.getElementById('ultraCheck');if(!box)return;
  const c=CHECKLISTS[activeMachine]||CHECKLISTS.cranes;
  if(!checkState){box.innerHTML=`<p class="small">${esc(c.title)}: ${c.steps.length} kroków w kolejności. Odhaczaj dopiero po wypowiedzeniu na głos, co sprawdzasz.</p><div class="row"><button onclick="ultraCheckStart(false)">▶ Start checklisty</button><button class="secondary" onclick="ultraCheckStart(true)">🎲 Start z losową usterką</button><button class="secondary" onclick="ultraPrintChecklist()">🖨️ Drukuj checklistę</button></div>`;return}
  const done=checkState.steps.filter(Boolean).length;
  box.innerHTML=`<h3>${esc(c.title)}</h3><div class="progress"><div class="bar" style="width:${pct(done,c.steps.length)}%"></div></div>
  <p class="small">Odhaczone ${done}/${c.steps.length}. Kolejność ma znaczenie — jak przed komisją.</p>`+
  c.steps.map((s,i)=>`<label class="ultra-check-step ${checkState.steps[i]?'done':''}"><input type="checkbox" ${checkState.steps[i]?'checked':''} onchange="ultraCheckToggle(${i},this.checked)"> <span><b>${i+1}. ${esc(s[0])}</b><small>${esc(s[1])}</small></span></label>`).join('')+
  (checkState.fault?`<div class="feedback" style="display:block">⚠️ <b>Usterka do wykrycia:</b> ${esc(checkState.fault[0])}<br><button class="secondary" onclick="ultraCheckFault()">Pokaż prawidłową reakcję</button><span id="ultraFaultAnswer">${checkState.faultShown?'<br><b>'+esc(checkState.fault[1])+'</b>':''}</span></div>`:'')+
  (done===c.steps.length?`<div class="feedback good" style="display:block">✅ Checklista ukończona w ${Math.round((Date.now()-checkState.startedAt)/1000)} s. Tak ma wyglądać obsługa codzienna: dokumentacja → oględziny → próby → strefa → po pracy.</div><button onclick="ultraCheckFinish()">Zapisz wynik</button>`:'')+
  `<div class="row"><button class="secondary" onclick="ultraCheckStart(false)">Od nowa</button><button class="secondary" onclick="ultraCheckStart(true)">Nowa losowa usterka</button></div>`;
}
window.ultraCheckToggle=function(i,val){if(checkState){checkState.steps[i]=!!val;renderChecklist()}};
window.ultraCheckFault=function(){if(checkState){checkState.faultShown=true;renderChecklist()}};
window.ultraCheckFinish=function(){
  if(!checkState)return;
  ultra().checkLog.unshift({at:Date.now(),machine:activeMachine,sec:Math.round((Date.now()-checkState.startedAt)/1000),fault:!!checkState.fault});
  ultra().checkLog=ultra().checkLog.slice(0,30);saveUltra();checkState=null;renderChecklist();toast('✅ Wynik checklisty zapisany');
};
window.ultraPrintChecklist=function(){
  const c=CHECKLISTS[activeMachine]||CHECKLISTS.cranes;
  printUltra(c.title,'<h1>'+esc(c.title)+'</h1><p>Data: __________ Operator: __________ Maszyna: __________</p>'+
    c.steps.map((s,i)=>'<div class="q"><b>☐ '+(i+1)+'. '+esc(s[0])+'</b><p>'+esc(s[1])+'</p></div>').join('')+
    '<p><b>Usterki stwierdzone:</b> ________________________________________</p><p><b>Decyzja:</b> ☐ dopuszczam do pracy ☐ STOP — zgłaszam konserwatorowi</p>');
};

/* ---------- cloze z formuły OTC + dziennik komisji ---------- */
window.ultraCloze=function(){
  if(typeof OTC_CARDS==='undefined'){toast('Karty OTC są tylko w module żurawi.');return}
  clozeCard=OTC_CARDS[Math.floor(Math.random()*OTC_CARDS.length)];
  const box=document.getElementById('ultraClozeBox');if(!box)return;
  const hidden=clozeCard.formula.replace(/\d+(?:[.,]\d+)?/g,'_____');
  box.innerHTML=`<div class="super-flash-card"><div class="small">Karta OTC ${clozeCard.n}: ${esc(clozeCard.title)}</div>
  <p>Uzupełnij z głowy brakujące liczby w formule do komisji:</p><p><i>${esc(hidden)}</i></p>
  <div class="row"><button onclick="ultraClozeReveal()">Pokaż formułę</button><button class="secondary" onclick="ultraCloze()">Losuj inną kartę</button></div>
  <div id="ultraClozeAnswer"></div></div>`;
};
window.ultraClozeReveal=function(){
  const el=document.getElementById('ultraClozeAnswer');
  if(el&&clozeCard)el.innerHTML=`<div class="feedback good" style="display:block">${esc(clozeCard.formula)}</div>`;
};
window.ultraOtcSim=function(){
  if(typeof startOtcSimulator!=='function'){toast('Symulator komisji OTC jest w module żurawi.');return}
  ultra().otcSimLog.unshift({at:Date.now(),machine:activeMachine});
  ultra().otcSimLog=ultra().otcSimLog.slice(0,30);saveUltra();
  hideUltra();startOtcSimulator();
};

/* ---------- wyszukiwarka bez polskich znaków ---------- */
window.ultraSearch=function(){
  const term=norm(document.getElementById('ultraSearchInput')?.value||'');
  const box=document.getElementById('ultraSearchResults');if(!box)return;
  if(term.length<2){box.innerHTML='<p class="small">Wpisz co najmniej 2 znaki. Działa bez polskich znaków: „ogranicznik”, „zawiesia”, „dziennik”.</p>';return}
  const hits=QUESTIONS.filter(q=>norm(q.id+' '+q.q+' '+q.a.join(' ')+' '+(state.notes[q.id]||'')).includes(term)).slice(0,40);
  box.innerHTML=hits.length?hits.map(q=>`<div class="q-row" onclick="hideUltra();openQuestionDetail(${q.id})"><span class="q-dot ${questionStatus(q)}"></span><div class="q-preview"><b>Pytanie ${q.id} • ${esc(deptOf(q))}</b><span>${esc(clean(q.q))}</span></div><b>${statsOf(q).attempts?pct(statsOf(q).correct,statsOf(q).attempts)+'%':'—'}</b></div>`).join('')
    :'<p class="small">Brak wyników dla „'+esc(term)+'”.</p>';
};

/* ---------- dane: pełna kopia, walidacja, szyfrowanie ---------- */
const ULTRA_EXCLUDE_KEYS=['udt_gist_token'];
function allLocalData(){
  const data={};
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(!k||ULTRA_EXCLUDE_KEYS.includes(k))continue;
    if(k.startsWith('udt_')||k.startsWith('udt-'))data[k]=localStorage.getItem(k);
  }
  data[KEY]=JSON.stringify(state);
  return data;
}
function storageBytes(){
  let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+(localStorage.getItem(k)||'').length)*2}
  return n;
}
window.ultraExportFull=function(){
  const payload={app:'UDT Trainer',kind:'full-backup',version:ULTRA_VERSION,exportedAt:new Date().toISOString(),activeMachine,keys:allLocalData()};
  download('udt-trainer-pelna-kopia-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(payload,null,2),'application/json');
  try{localStorage.setItem('udt_mega_last_export',String(Date.now()))}catch(e){}
  toast('📦 Pełna kopia: moduły, Akademia, daty egzaminów, plan dnia i preferencje (bez tokenu Gista).');
};
function validateFullBackup(x){
  const problems=[];
  if(!x||typeof x!=='object')problems.push('plik nie jest obiektem JSON');
  else if(x.kind!=='full-backup'||!x.keys||typeof x.keys!=='object')problems.push('brak pola kind=full-backup albo keys');
  else{
    const keys=Object.keys(x.keys);
    if(!keys.length)problems.push('kopia nie zawiera żadnych kluczy');
    keys.forEach(k=>{
      if(ULTRA_EXCLUDE_KEYS.includes(k))problems.push('kopia zawiera token Gista — odrzucam ze względów bezpieczeństwa');
      if(typeof x.keys[k]!=='string')problems.push('klucz '+k+' nie jest tekstem');
    });
    Object.values(MACHINE_META).forEach(m=>{
      if(x.keys[m.key]){try{const s=JSON.parse(x.keys[m.key]);if(!s.stats||typeof s.stats!=='object')problems.push('moduł '+m.short+': brak stats')}catch(e){problems.push('moduł '+m.short+': uszkodzony JSON')}}
    });
  }
  return problems;
}
window.ultraImportFull=function(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
    try{
      const x=JSON.parse(r.result),problems=validateFullBackup(x);
      if(problems.length){alert('Import wstrzymany:\n- '+problems.join('\n- '));return}
      const keys=Object.keys(x.keys);
      const summary=Object.entries(MACHINE_META).map(([id,m])=>{
        if(!x.keys[m.key])return m.short+': brak w kopii';
        const s=JSON.parse(x.keys[m.key]);const attempts=Object.values(s.stats||{}).reduce((a,v)=>a+(+v.attempts||0),0);
        return m.short+': '+attempts+' odpowiedzi, '+(s.history||[]).length+' sesji';
      }).join('\n');
      if(!confirm('Podgląd importu pełnej kopii z '+(x.exportedAt||'nieznanej daty')+':\n'+summary+'\nKluczy do nadpisania: '+keys.length+'.\nNajpierw zapiszę migawkę bezpieczeństwa. Kontynuować?'))return;
      if(typeof superSnapshot==='function')superSnapshot(true);
      keys.forEach(k=>localStorage.setItem(k,x.keys[k]));
      toast('✅ Zaimportowano pełną kopię. Odświeżam…');setTimeout(()=>location.reload(),700);
    }catch(e){alert('Nieprawidłowy plik pełnej kopii.')}
  };
  r.readAsText(f);ev.target.value='';
};
async function ultraKey(password,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function b64(buf){return btoa(String.fromCharCode(...new Uint8Array(buf)))}
function unb64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
window.ultraExportEncrypted=async function(){
  if(!crypto?.subtle){alert('Ta przeglądarka nie obsługuje WebCrypto.');return}
  const password=prompt('Hasło do zaszyfrowanej kopii (min. 8 znaków). Zapomniane hasło = kopia bezużyteczna.');
  if(!password||password.length<8){toast('Hasło za krótkie — anulowano.');return}
  const payload=JSON.stringify({app:'UDT Trainer',kind:'full-backup',version:ULTRA_VERSION,exportedAt:new Date().toISOString(),activeMachine,keys:allLocalData()});
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await ultraKey(password,salt);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(payload));
  download('udt-trainer-kopia-szyfrowana.json',JSON.stringify({app:'UDT Trainer',kind:'encrypted-full-backup',version:ULTRA_VERSION,salt:b64(salt),iv:b64(iv),data:b64(cipher)},null,2),'application/json');
  toast('🔐 Zaszyfrowana kopia pobrana (AES-GCM).');
};
window.ultraImportEncrypted=function(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=async()=>{
    try{
      const x=JSON.parse(r.result);
      if(x.kind!=='encrypted-full-backup')throw new Error('format');
      const password=prompt('Hasło do zaszyfrowanej kopii:');if(!password)return;
      const key=await ultraKey(password,unb64(x.salt));
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(x.iv)},key,unb64(x.data));
      const backup=JSON.parse(new TextDecoder().decode(plain));
      const problems=validateFullBackup(backup);
      if(problems.length){alert('Import wstrzymany:\n- '+problems.join('\n- '));return}
      if(!confirm('Odszyfrowano kopię z '+(backup.exportedAt||'')+'. Nadpisać '+Object.keys(backup.keys).length+' kluczy? Najpierw migawka bezpieczeństwa.'))return;
      if(typeof superSnapshot==='function')superSnapshot(true);
      Object.entries(backup.keys).forEach(([k,v])=>localStorage.setItem(k,v));
      toast('✅ Zaimportowano szyfrowaną kopię. Odświeżam…');setTimeout(()=>location.reload(),700);
    }catch(e){alert('Nie udało się odszyfrować — złe hasło albo uszkodzony plik.')}
  };
  r.readAsText(f);ev.target.value='';
};
window.ultraPersist=async function(){
  try{
    const ok=navigator.storage?.persist?await navigator.storage.persist():false;
    const est=navigator.storage?.estimate?await navigator.storage.estimate():null;
    toast(ok?'📌 Pamięć trwała włączona — przeglądarka nie wyczyści danych tak łatwo.':'ℹ️ Przeglądarka nie przyznała pamięci trwałej. Kopie plikowe nadal są kluczowe.');
    if(est)announce('Zajęte '+(est.usage||0)+' z '+(est.quota||0)+' bajtów');
    renderUltra();
  }catch(e){toast('Nie udało się poprosić o pamięć trwałą.')}
};
window.ultraIntegrity=function(){
  const ids=new Set(),dup=[];
  QUESTIONS.forEach(q=>{if(ids.has(q.id))dup.push(q.id);ids.add(q.id)});
  const badCorrect=QUESTIONS.filter(q=>!(q.correct>=0&&q.correct<q.a.length)).length;
  const byPos=[0,0,0,0];QUESTIONS.forEach(q=>{if(byPos[q.correct]!==undefined)byPos[q.correct]++});
  const seenText={},nearDup=[];
  QUESTIONS.forEach(q=>{const k=norm(q.q).slice(0,90);if(seenText[k]&&seenText[k]!==q.id)nearDup.push(seenText[k]+'≈'+q.id);else seenText[k]=q.id});
  const box=document.getElementById('ultraIntegrityBox');
  if(box)box.innerHTML=`<div class="feedback" style="display:block">🔎 Integralność bazy ${esc(MACHINE_META[activeMachine].short)}: ${QUESTIONS.length} pytań, duplikaty ID: ${dup.length||'brak'}, błędne klucze: ${badCorrect||'brak'}, bliskie duplikaty treści: ${nearDup.length?nearDup.slice(0,12).join(', '):'brak'}.<br>Balans poprawnych odpowiedzi A/B/C/D: ${byPos.join(' / ')} (${byPos.map(n=>pct(n,QUESTIONS.length)+'%').join(' / ')}).</div>`;
};

/* ---------- eksporty ustne/OTC, raport A4, zgłoszenia ---------- */
function printUltra(title,body){
  const w=window.open('','_blank');if(!w){alert('Przeglądarka zablokowała nowe okno.');return}
  w.document.write('<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#111;line-height:1.45}h1{font-size:22px}.q{border:1px solid #ccc;border-radius:10px;padding:12px;margin:10px 0;break-inside:avoid}.ok{color:#067a2e;font-weight:700}</style></head><body>'+body+'</body></html>');
  w.document.close();w.focus();setTimeout(()=>w.print(),300);
}
window.ultraExportOral=function(){
  const lines=['# Karty ustne i OTC — '+MACHINE_META[activeMachine].name,''];
  const tasks=(typeof ORAL_TASKS!=='undefined'&&ORAL_TASKS[activeMachine])||[];
  tasks.forEach(t=>{lines.push('## '+t.title,'','Polecenie: '+t.prompt,'','Kroki:');t.steps.forEach((s,i)=>lines.push((i+1)+'. '+s));lines.push('','Formuła: '+t.answer,'','Pułapka: '+t.trap,'')});
  if(activeMachine==='cranes'&&typeof OTC_CARDS!=='undefined'){
    lines.push('# Karty OTC (21)','');
    OTC_CARDS.forEach(c=>{lines.push('## OTC '+c.n+'. '+c.title,'','Cel: '+c.goal,'','Kroki:');c.steps.forEach((s,i)=>lines.push((i+1)+'. '+s));lines.push('','Formuła: '+c.formula,'','Typowe błędy:');c.errors.forEach(e=>lines.push('- '+e));lines.push('')});
  }
  if(lines.length<=2)lines.push('Brak kart ustnych w tym module.');
  download('udt-'+activeMachine+'-karty-ustne-otc.md',lines.join('\n'),'text/markdown;charset=utf-8');
};
window.ultraPrintA4=function(){
  const causes=errorCauses().slice(0,5);
  const numbers=QUESTIONS.filter(q=>/\d/.test(correctText(q))).sort((a,b)=>(statsOf(b).wrong||0)-(statsOf(a).wrong||0)).slice(0,15);
  const c=CHECKLISTS[activeMachine]||CHECKLISTS.cranes;
  printUltra('Raport na egzamin UDT','<h1>🎓 Raport na egzamin — '+esc(MACHINE_META[activeMachine].name)+'</h1><p>'+new Date().toLocaleString('pl-PL')+'</p>'+
    '<h2>Przyczyny błędów</h2>'+(causes.length?causes.map(x=>'<p>'+esc(TRAP_LABELS[x.kind]||x.kind)+': '+x.wrong+' błędów w '+x.questions+' pytaniach</p>').join(''):'<p>Brak błędów w statystykach.</p>')+
    '<h2>Liczby do powtórki</h2>'+numbers.map(q=>'<div class="q"><b>Pytanie '+q.id+'</b><p>'+esc(clean(q.q))+'</p><p class="ok">✅ '+esc(correctText(q))+'</p></div>').join('')+
    '<h2>'+esc(c.title)+'</h2>'+c.steps.map((s,i)=>'<p>☐ '+(i+1)+'. <b>'+esc(s[0])+'</b> — '+esc(s[1])+'</p>').join(''));
};
window.ultraReportQuestion=function(){
  const q=pool[current];if(!q){toast('Najpierw otwórz pytanie w sesji.');return}
  const reason=prompt('Co jest nie tak z pytaniem '+q.id+' albo wyjaśnieniem?');
  if(!reason)return;
  ultra().reports.unshift({id:q.id,machine:activeMachine,reason,at:Date.now(),question:clean(q.q)});
  ultra().reports=ultra().reports.slice(0,100);saveUltra();toast('🚩 Zgłoszenie zapisane w ULTRA → Dane.');
};
window.ultraExportReports=function(){
  const r=ultra().reports;
  if(!r.length){toast('Brak zgłoszeń błędów.');return}
  const lines=['# Zgłoszenia błędów UDT Trainer',''];
  r.forEach(x=>{lines.push('## '+x.machine+' • pytanie '+x.id,'',x.question,'','Zgłoszenie: '+x.reason,'Data: '+new Date(x.at).toLocaleString('pl-PL'),'');});
  download('udt-zgloszenia-bledow.md',lines.join('\n'),'text/markdown;charset=utf-8');
};

/* ---------- preferencje ULTRA ---------- */
window.ultraPref=function(key,val){
  ultra().prefs[key]=val;saveUltra();renderUltra();
  toast('Zapisano ustawienie ULTRA.');
};
window.ultraWeeklyGoal=function(v){
  ultra().prefs.weeklyGoal=Math.max(1,Math.min(7,+v||5));saveUltra();renderUltra();
};
window.ultraSitePreset=function(){
  try{
    const p=JSON.parse(localStorage.getItem('udt_mega_prefs_v1')||'{}');
    Object.assign(p,{bigAnswers:true,oneHand:true,autoRead:true,focus:true});
    localStorage.setItem('udt_mega_prefs_v1',JSON.stringify(p));
  }catch(e){}
  document.documentElement.classList.add('mega-biganswers','mega-onehand','mega-focus');
  toast('🦺 Preset placu budowy: wielkie przyciski, jedna ręka, fokus, auto-czytanie (od następnego pytania).');
};

/* ---------- raport po sesji (wrapper na finish) ---------- */
function sessionReportHTML(){
  const answered=answersLog.length;if(!answered)return '';
  const wrong=answersLog.filter(x=>!x.isGood);
  const byDept={};
  answersLog.forEach(x=>{const q=QUESTIONS.find(z=>z.id===x.id);if(!q)return;const d=deptOf(q);
    byDept[d]=byDept[d]||{n:0,ok:0};byDept[d].n++;if(x.isGood)byDept[d].ok++});
  const deptRows=Object.entries(byDept).sort((a,b)=>(a[1].ok/a[1].n)-(b[1].ok/b[1].n))
    .map(([d,v])=>`<div class="super-bar-row"><span>${esc(d)}</span><div class="progress"><div class="bar" style="width:${pct(v.ok,v.n)}%"></div></div><b>${v.ok}/${v.n}</b></div>`).join('');
  const causes={};wrong.forEach(x=>{const q=QUESTIONS.find(z=>z.id===x.id);if(q)causes[trapKind(q)]=(causes[trapKind(q)]||0)+1});
  const causeText=Object.entries(causes).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${TRAP_LABELS[k]||k}: ${n}`).join(' • ');
  const prev=(state.history||[])[1];
  const nowPct=pct(correct,answered);
  const compare=prev?`Poprzednia sesja: ${prev.pct}% — teraz ${nowPct}% (${nowPct>=prev.pct?'▲':'▼'} ${Math.abs(nowPct-prev.pct)} pkt proc.).`:'Pierwsza sesja w historii — punkt odniesienia ustawiony.';
  const weakest=Object.entries(byDept).filter(([,v])=>v.n>=2).sort((a,b)=>(a[1].ok/a[1].n)-(b[1].ok/b[1].n))[0];
  return `<div id="ultraSessionReport" class="session-kind-summary">
    <b>🧾 Raport ULTRA po sesji: ${correct}/${answered} (${nowPct}%)</b>
    <p class="small">${esc(compare)}</p>
    ${causeText?`<p class="small"><b>Przyczyny błędów:</b> ${esc(causeText)}</p>`:''}
    ${deptRows}
    <p class="small"><b>Co dalej:</b> ${wrong.length?'najpierw napraw błędy z tej sesji, potem porcja SRS.':'czysto — porcja SRS albo symulator.'}${weakest?' Najsłabszy dział sesji: '+esc(weakest[0])+'.':''}</p>
    <div class="row">
      ${wrong.length?'<button onclick="retryWrong()">🩹 Napraw błędy</button>':''}
      <button class="secondary" onclick="ultraSession(\'due20\')">🔁 SRS: porcja 20</button>
      <button class="secondary" onclick="ultraCopySessionReport()">📋 Kopiuj raport</button>
      <button class="secondary" onclick="backToMenu()">Koniec na dziś</button>
    </div></div>`;
}
window.ultraCopySessionReport=function(){
  const el=document.getElementById('ultraSessionReport');
  const text=el?el.innerText:'Brak raportu sesji.';
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast('📋 Raport skopiowany'));
  else prompt('Skopiuj raport:',text);
};
const _finishUltra=window.finish;
if(typeof _finishUltra==='function'){
  window.finish=function(completed=false,skipConfirm=false){
    _finishUltra(completed,skipConfirm);
    const result=document.getElementById('result');
    if(result&&!result.classList.contains('hidden')&&answersLog.length){
      document.getElementById('ultraSessionReport')?.remove();
      const wrap=document.createElement('div');wrap.innerHTML=sessionReportHTML();
      const node=wrap.firstElementChild;
      if(node)result.insertBefore(node,document.getElementById('reviewBox'));
      announce('Sesja zakończona. Wynik '+correct+' na '+answersLog.length+'.');
    }
  };
}

/* ---------- efekty po odpowiedzi: ikony, druga szansa, fuzz SRS ---------- */
const requeued=new Set();
if(typeof addAnswerEffect==='function'){
  addAnswerEffect(({item,idx,isGood})=>{
    document.querySelectorAll('#answers .answer').forEach((b,i)=>{
      if(b.dataset.ultraIcon)return;b.dataset.ultraIcon='1';
      if(i===item.correct)b.insertAdjacentHTML('afterbegin','<span aria-hidden="true">✓ </span>');
      else if(i===idx&&!isGood)b.insertAdjacentHTML('afterbegin','<span aria-hidden="true">✗ </span>');
    });
    announce(isGood?'Poprawna odpowiedź.':'Błędna odpowiedź. Poprawna: '+correctText(item));
    if(!isGood&&ultra().prefs.secondChance&&!examSimulator&&!requeued.has(item.id)&&pool.length-current>3){
      requeued.add(item.id);
      const at=Math.min(pool.length,current+6);
      pool.splice(at,0,item);
      toast('🔁 Druga szansa: to pytanie wróci za kilka pytań.');
    }
  });
}
const _updateSRS=window.updateSRS;
if(typeof _updateSRS==='function'){
  window.updateSRS=function(st,ok){
    const r=_updateSRS(st,ok);
    try{
      if(ultra().prefs.fuzz&&st&&st.due&&st.due>Date.now()+86400000){
        const span=st.due-Date.now();
        st.due=Math.round(Date.now()+span*(0.9+Math.random()*0.2));
      }
    }catch(e){}
    return r;
  };
}
/* migawka przed przywróceniem migawki */
const _restoreSnap=window.superRestoreSnapshot;
if(typeof _restoreSnap==='function'){
  window.superRestoreSnapshot=function(i){
    if(typeof superSnapshot==='function')superSnapshot(true);
    return _restoreSnap(i);
  };
}

/* ---------- karty ustne dla ładowarek ---------- */
if(typeof ORAL_TASKS!=='undefined'&&!ORAL_TASKS.loaders){
  ORAL_TASKS.loaders=[
    {id:'oral:loaders:1',title:'Poziom oleju hydraulicznego',prompt:'Sprawdź poziom oleju hydraulicznego w ramach obsługi codziennej.',
     steps:['Ustaw ładowarkę poziomo, osprzęt opuść na grunt.','Wskaż zbiornik i wziernik/bagnet.','Odczytaj poziom i sprawdź szczelność.','Uzupełnij właściwym olejem bez przekraczania maksimum.'],
     answer:'Poziom odczytuję w położeniu wymaganym przez instrukcję, bo położenie siłowników zmienia odczyt. Rodzaj oleju potwierdzam w instrukcji.',
     trap:'Nie otwieraj układu pod ciśnieniem i nie mieszaj przypadkowych olejów.'},
    {id:'oral:loaders:2',title:'Szybkozłącze osprzętu',prompt:'Sprawdź zamocowanie osprzętu na szybkozłączu.',
     steps:['Opuść osprzęt i odciąż złącze.','Sprawdź sworznie, blokady i wskaźniki zablokowania.','Wykonaj próbę lekkiego uniesienia i przechyłu.','Przy braku pewnej blokady nie podnoś ładunku.'],
     answer:'Osprzęt ma być zablokowany mechanicznie i potwierdzony wskaźnikiem. Brak pewności oznacza STOP.',
     trap:'Nie ufaj samemu „kliknięciu” — sprawdź blokadę wzrokowo i próbą.'},
    {id:'oral:loaders:3',title:'Przegub ramy i blokada',prompt:'Omów obsługę przegubu ramy ładowarki.',
     steps:['Wskaż przegub i siłowniki skrętu.','Sprawdź luzy, smarowanie i wycieki.','Załóż blokadę przegubu do obsługi/transportu zgodnie z instrukcją.','Po obsłudze usuń blokadę przed jazdą.'],
     answer:'Przegub umożliwia skręt, ale przy obsłudze grozi zgnieceniem. Blokada jest obowiązkowa tam, gdzie wymaga jej instrukcja.',
     trap:'Nigdy nie stawaj w strefie zgniecenia przegubu przy pracującym silniku.'},
    {id:'oral:loaders:4',title:'Opony i hamulce',prompt:'Wykonaj kontrolę opon i hamulców przed pracą.',
     steps:['Sprawdź ciśnienie i uszkodzenia opon.','Skontroluj hamulec zasadniczy i postojowy.','Wykonaj powolną próbę jazdy i hamowania.','Usterkę zgłoś i nie wyjeżdżaj do pracy.'],
     answer:'Ciśnienie i stan opon wpływają na stateczność z ładunkiem, a hamulce sprawdzam próbą, nie samym pedałem.',
     trap:'Niedopompowana opona z ładunkiem to ryzyko przewrócenia, nie tylko zużycia.'},
    {id:'oral:loaders:5',title:'Podnoszenie i transport ładunku',prompt:'Omów bezpieczne podnoszenie i przewożenie ładunku ładowarką.',
     steps:['Sprawdź masę ładunku i udźwig dla osprzętu.','Podnoś powoli, ładunek nisko i cofnięty.','Jedź powoli, unikaj gwałtownego skrętu z podniesionym ładunkiem.','Opuszczaj na stabilnym podłożu, poza strefą ludzi.'],
     answer:'Ładunek przewożę nisko, bo wysoki środek ciężkości i skręt przegubowy szybko zabierają stateczność.',
     trap:'Jazda z wysoko podniesioną łyżką to klasyczna przyczyna przewrócenia ładowarki.'},
    {id:'oral:loaders:6',title:'Układ chłodzenia i silnik',prompt:'Sprawdź układ chłodzenia i podstawowe czynności przy silniku.',
     steps:['Kontroluj na ostudzonym silniku.','Sprawdź poziom płynu, przewody i chłodnicę.','Skontroluj olej silnikowy i wycieki.','Uzupełniaj zgodnie z instrukcją.'],
     answer:'Gorący układ chłodzenia jest pod ciśnieniem — korek otwieram dopiero po ostudzeniu.',
     trap:'Otwarcie korka gorącej chłodnicy grozi poparzeniem.'}
  ];
}
const _oralSupported=window.oralSupported;
if(typeof _oralSupported==='function'){
  window.oralSupported=function(){return _oralSupported()||activeMachine==='loaders'};
}

/* ---------- panel ULTRA ---------- */
function recordsHTML(){
  const sims=(state.history||[]).filter(h=>h.mode==='simulator'||h.mode==='exam');
  const bestSim=sims.length?Math.max(...sims.map(h=>+h.pct||0)):null;
  const last5=sims.slice(0,5);
  const trend=last5.length?Math.round(last5.reduce((a,h)=>a+(+h.pct||0),0)/last5.length):null;
  const days7=new Set(state.studyDays||[]);
  let studied7=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);
    const k=typeof calendarDayKey==='function'?calendarDayKey(d):d.toISOString().slice(0,10);if(days7.has(k))studied7++}
  const goal=ultra().prefs.weeklyGoal;
  return `<div class="super-hero">
    <div><span>🪤 Pijawki</span><b>${leeches().length}</b><small>4+ błędów, skuteczność &lt;60%</small></div>
    <div><span>🔁 Zaległe SRS</span><b>${typeof srsDueQuestions==='function'?srsDueQuestions().length:0}</b><small>porcje po 20, bez paniki</small></div>
    <div><span>🎓 Najlepszy symulator</span><b>${bestSim===null?'—':bestSim+'%'}</b><small>średnia ostatnich 5: ${trend===null?'—':trend+'%'}</small></div>
    <div><span>📅 Cel tygodniowy</span><b>${studied7}/${goal} dni</b><small>elastycznie, pod pracę na Glovo</small></div>
    <div><span>🔥 Seria</span><b>${typeof studyStreak==='function'?studyStreak():0} dni</b><small>rekord poprawnych z rzędu: ${state.bestStreakCorrect||0}</small></div>
    <div><span>💾 Dane lokalne</span><b>${Math.round(storageBytes()/1024)} KB</b><small>limit przeglądarki ok. 5 MB</small></div>
  </div>`;
}
function renderUltra(){
  const panel=document.getElementById('ultraPanel');if(!panel)return;
  const u=ultra(),causes=errorCauses(),due=typeof srsDueQuestions==='function'?srsDueQuestions().length:0;
  const backlogDays=due?Math.ceil(due/40):0;
  panel.innerHTML=`
  <div class="toolbar"><div><h1>🛸 ULTRA ${ULTRA_VERSION}</h1><div class="small">${esc(MACHINE_META[activeMachine].name)} — checklista, sprinty, przyczyny błędów, raport sesji i pełna kopia danych. Postęp, pytania i SRS bez zmian.</div></div>
  <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
  ${recordsHTML()}
  ${due>60?`<div class="feedback" style="display:block">🔁 Backlog SRS: <b>${due}</b> zaległych. Plan bez spiny: ok. 40 dziennie = <b>${backlogDays} dni</b> wyrównania. Zacznij od porcji 20.</div>`:''}

  <h2>🧠 Nauka ULTRA</h2>
  <div class="super-grid">
    <button onclick="ultraSession('leeches')">🪤 Rozbrajanie pijawek<small>${leeches().length} pytań, które wracają jak bumerang</small></button>
    <button onclick="ultraSession('interleave')">🔀 Miks przeplatany<small>działy na zmianę, nie blokami</small></button>
    <button onclick="ultraSession('traps')">🚫 Pułapki językowe<small>negacje, „zawsze/tylko”, odpowiedzi złożone</small></button>
    <button onclick="ultraSession('due20')">🔁 Zaległe SRS 20<small>porcja backlogu</small></button>
  </div>
  <h3>Przyczyny Twoich błędów</h3>
  ${causes.length?`<div class="super-grid">${causes.map(c=>`<button onclick="ultraSession('cause:${c.kind}')">${esc(TRAP_LABELS[c.kind]||c.kind)}<small>${c.wrong} błędów w ${c.questions} pytaniach — ćwicz tylko te</small></button>`).join('')}</div>`:'<p class="small">Brak błędów w statystykach tego modułu.</p>'}

  <h2>🔢 Sprint liczb z głowy</h2>
  <p class="small">Wpisujesz wartość bez ABC. Rekord: ${u.numStats.best}/15, łącznie ${u.numStats.ok}/${u.numStats.n}.</p>
  <div id="ultraNum"><button onclick="ultraNumStart()">▶ Start: 15 liczb</button></div>

  <h2>⚡ Sprint prawda/fałsz</h2>
  <p class="small">Proponowana odpowiedź — prawda czy pułapka? Rekord: ${u.tfStats.best}/15, łącznie ${u.tfStats.ok}/${u.tfStats.n}.</p>
  <div id="ultraTf"><button onclick="ultraTfStart()">▶ Start: 15 pułapek</button></div>

  <h2>✅ Checklista obsługi codziennej</h2>
  <div id="ultraCheck"></div>
  <p class="small">Ukończone checklisty: ${u.checkLog.length}${u.checkLog[0]?' • ostatnia '+new Date(u.checkLog[0].at).toLocaleString('pl-PL'):''}</p>

  <h2>🎓 Komisja i formuła OTC</h2>
  <div class="row">
    <button onclick="ultraOtcSim()">🎭 Symulator komisji OTC</button>
    <button class="secondary" onclick="ultraCloze()">🧩 Cloze: liczby w formule OTC</button>
    <button class="secondary" onclick="showOralSetup()">🎙️ Karty ustne${activeMachine==='loaders'?' (nowe dla ładowarek)':''}</button>
  </div>
  <p class="small">Próby symulatora komisji z ULTRA: ${u.otcSimLog.length}${u.otcSimLog[0]?' • ostatnia '+new Date(u.otcSimLog[0].at).toLocaleString('pl-PL'):''}</p>
  <div id="ultraClozeBox"></div>

  <h2>🔎 Szukaj bez polskich znaków</h2>
  <div class="row"><input id="ultraSearchInput" placeholder="np. ogranicznik, zawiesia, dziennik" style="flex:1;min-width:180px" oninput="ultraSearch()"></div>
  <div id="ultraSearchResults" class="q-list"></div>

  <h2>♿ Udogodnienia ULTRA</h2>
  <div class="super-grid">
    <button class="${u.prefs.secondChance?'':'secondary'}" onclick="ultraPref('secondChance',${!u.prefs.secondChance})">🔁 Druga szansa: ${u.prefs.secondChance?'WŁ':'WYŁ'}<small>błędne pytanie wraca po kilku pytaniach</small></button>
    <button class="${u.prefs.fuzz?'':'secondary'}" onclick="ultraPref('fuzz',${!u.prefs.fuzz})">🎲 Fuzz SRS: ${u.prefs.fuzz?'WŁ':'WYŁ'}<small>terminy ±10%, bez zbijania w jeden dzień</small></button>
    <button class="${u.prefs.announce?'':'secondary'}" onclick="ultraPref('announce',${!u.prefs.announce})">🔊 Komunikaty głosowe czytnika: ${u.prefs.announce?'WŁ':'WYŁ'}<small>aria-live po odpowiedzi i sesji</small></button>
    <button onclick="ultraSitePreset()">🦺 Preset placu budowy<small>wielkie przyciski, jedna ręka, fokus, auto-czytanie</small></button>
  </div>
  <div class="field"><label>Cel tygodniowy (dni nauki)</label>
    <select onchange="ultraWeeklyGoal(this.value)">${[3,4,5,6,7].map(n=>`<option value="${n}" ${u.prefs.weeklyGoal===n?'selected':''}>${n} dni / tydzień</option>`).join('')}</select></div>

  <h2>📦 Dane i bezpieczeństwo</h2>
  <div class="super-grid">
    <button onclick="ultraExportFull()">📦 Pełna kopia WSZYSTKIEGO<small>moduły + Akademia + daty + plan + prefs, bez tokenu</small></button>
    <button class="secondary" onclick="document.getElementById('ultraImportFile').click()">📥 Import pełnej kopii<small>podgląd i walidacja przed nadpisaniem</small></button>
    <button onclick="ultraExportEncrypted()">🔐 Kopia szyfrowana hasłem<small>AES-GCM, do pliku lub Gista</small></button>
    <button class="secondary" onclick="document.getElementById('ultraImportEncFile').click()">🔓 Import szyfrowanej kopii</button>
    <button class="secondary" onclick="ultraPersist()">📌 Pamięć trwała PWA<small>poproś przeglądarkę o nieczyszczenie danych</small></button>
    <button class="secondary" onclick="ultraIntegrity()">🔎 Integralność bazy<small>duplikaty, klucze, balans A/B/C/D</small></button>
    <button class="secondary" onclick="ultraExportOral()">🎙️ Eksport kart ustnych/OTC<small>Markdown z formułami</small></button>
    <button class="secondary" onclick="ultraPrintA4()">🖨️ Raport A4 na egzamin<small>błędy + liczby + checklista</small></button>
    <button class="secondary" onclick="ultraExportReports()">🚩 Zgłoszenia błędów (${u.reports.length})<small>eksport listy do poprawy treści</small></button>
  </div>
  <input id="ultraImportFile" class="hidden" type="file" accept="application/json" onchange="ultraImportFull(event)">
  <input id="ultraImportEncFile" class="hidden" type="file" accept="application/json" onchange="ultraImportEncrypted(event)">
  <div id="ultraIntegrityBox"></div>
  <p class="small">W sesji masz dodatkowo przycisk „🚩 Zgłoś błąd pytania”. Raport ULTRA dokleja się sam na ekranie wyniku każdej sesji.</p>`;
  renderChecklist();
}
function hideUltra(){document.getElementById('ultraPanel')?.classList.add('hidden')}
window.hideUltra=hideUltra;
window.showUltra=function(){
  ensureUltraUI();
  if(typeof hideMainPanels==='function')hideMainPanels();
  document.getElementById('superPanel')?.classList.add('hidden');
  document.getElementById('megaPanel')?.classList.add('hidden');
  hideUltra();
  const panel=document.getElementById('ultraPanel');panel.classList.remove('hidden');
  renderUltra();window.scrollTo({top:0,behavior:'auto'});
  panel.querySelector('h1')?.setAttribute('tabindex','-1');panel.querySelector('h1')?.focus({preventScroll:true});
};
function ensureUltraUI(){
  ultra();
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('ultraPanel')){
    const el=document.createElement('div');el.id='ultraPanel';el.className='card hidden super-panel ultra-panel';
    app.insertBefore(el,footer);
  }
  const dash=document.getElementById('dashboard');
  if(dash&&!document.getElementById('ultraHomeBtn')){
    const btn=document.createElement('button');
    btn.id='ultraHomeBtn';btn.className='ultra-home-btn';btn.onclick=()=>showUltra();
    btn.innerHTML='🛸 ULTRA<small>checklista OTC • sprint liczb • przyczyny błędów • raport sesji • pełna kopia</small>';
    const megaBtn=document.getElementById('megaHomeBtn');
    if(megaBtn&&megaBtn.parentNode===dash)dash.insertBefore(btn,megaBtn.nextSibling);
    else dash.prepend(btn);
  }
  const answers=document.getElementById('answers');
  if(answers&&answers.parentNode&&!document.getElementById('ultraQuizTools')){
    const tools=document.createElement('div');tools.id='ultraQuizTools';tools.className='super-quiz-tools study-only';
    tools.innerHTML='<button type="button" class="secondary" onclick="ultraReportQuestion()">🚩 Zgłoś błąd pytania</button>';
    answers.parentNode.insertBefore(tools,answers.nextSibling);
  }
  document.querySelectorAll('img.qimg').forEach(img=>{img.loading='lazy';img.decoding='async'});
}
const _hide=window.hideMainPanels;
window.hideMainPanels=function(){if(_hide)_hide();hideUltra()};
const _back=window.backToMenu;
window.backToMenu=function(){hideUltra();if(_back)_back()};
/* skróty PWA: ?go=srs|exam|otc|ultra */
function handleShortcut(){
  try{
    const go=new URLSearchParams(location.search).get('go');
    if(!go)return;
    setTimeout(()=>{
      if(go==='ultra')showUltra();
      else if(go==='exam'&&typeof startExamSimulator==='function')startExamSimulator();
      else if(go==='otc'&&typeof showOtcCards==='function')showOtcCards();
      else if(go==='srs')ultraSession('due20');
    },900);
  }catch(e){}
}
window.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{ensureUltraUI();handleShortcut()},0);setTimeout(ensureUltraUI,800)});
window.ULTRA_VERSION=ULTRA_VERSION;
window.__ultra={leeches,errorCauses,trapKind,validateFullBackup,CHECKLISTS};
})();
