
/* UDT Trainer 5.6.0 — PWA, offline, aktualizacje, chmura, statystyki, wyjaśnienia */
const UDT_VERSION='7.9.2';
let deferredInstallPrompt=null;
let newWorkerWaiting=null;

function ensureEnhancementUI(){
  const actions=document.querySelector('.top-actions');
  if(actions&&!document.getElementById('installBtn')){
    actions.insertAdjacentHTML('afterbegin',`<button id="installBtn" class="secondary hidden" onclick="installPWA()" title="Zainstaluj aplikację">📲 <span>Instaluj</span></button><button id="updateBtn" class="secondary hidden" onclick="applyAppUpdate()" title="Dostępna aktualizacja">🔄 Aktualizuj</button><span id="netBadge" class="net-badge" title="Stan połączenia">●</span>`);
  }
  const dash=document.querySelector('.dashboard-actions');
  if(dash&&!document.getElementById('syncBtn')){
    const first=Array.from(dash.children).find(x=>x.tagName==='BUTTON');
    const wrap=document.createElement('span');
    wrap.innerHTML=`<button id="syncBtn" class="secondary" onclick="showSyncPanel()">☁️ Synchronizacja</button>`;
    dash.appendChild(wrap.firstElementChild);
  }
  if(!document.getElementById('syncPanel')){
    const app=document.querySelector('.app');
    const el=document.createElement('div'); el.id='syncPanel'; el.className='card hidden';
    el.innerHTML=`<div class="toolbar"><div><h1>☁️ Synchronizacja</h1><div class="small">Postęp wszystkich modułów możesz trzymać w prywatnym GitHub Gist.</div></div><button class="secondary" onclick="backToMenu()">Zamknij</button></div>
      <div class="sync-grid">
        <div class="field"><label>GitHub token z uprawnieniem <code>gist</code></label><input id="gistToken" type="password" autocomplete="off" placeholder="github_pat_…"><div class="small">Token jest zapisywany tylko w pamięci tej przeglądarki. Nie trafia do kodu repozytorium.</div></div>
        <div class="field"><label>ID Gista (opcjonalnie)</label><input id="gistId" placeholder="Zostaw puste — utworzymy prywatny Gist"></div>
      </div>
      <div class="row" style="margin-top:12px"><button onclick="cloudPush()">⬆️ Wyślij postępy</button><button class="secondary" onclick="cloudPull()">⬇️ Pobierz postępy</button><button class="secondary" onclick="saveSyncConfig()">Zapisz ustawienia</button><button class="danger" onclick="clearSyncToken()">Usuń token</button></div>
      <div id="syncStatus" class="feedback" style="display:block;margin-top:12px">Synchronizacja jest opcjonalna. Eksport/import nadal działa bez konta.</div>`;
    const footer=document.querySelector('.footer'); app.insertBefore(el,footer);
  }
}

function updateNetworkBadge(){
  const b=document.getElementById('netBadge'); if(!b)return;
  const online=navigator.onLine; b.textContent=online?'● online':'● offline'; b.classList.toggle('offline',!online);
}
window.addEventListener('online',updateNetworkBadge); window.addEventListener('offline',updateNetworkBadge);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;document.getElementById('installBtn')?.classList.remove('hidden')});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;document.getElementById('installBtn')?.classList.add('hidden')});
async function installPWA(){if(!deferredInstallPrompt){alert('Jeśli przycisk instalacji systemowej się nie pojawia, użyj menu przeglądarki → „Zainstaluj aplikację” / „Dodaj do ekranu głównego”.');return}deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;document.getElementById('installBtn')?.classList.add('hidden')}

async function registerPWA(){
 if(!('serviceWorker' in navigator)||location.protocol==='file:')return;
 try{
   const reg=await navigator.serviceWorker.register('./sw.js?v=7.1.1-learning-fix',{updateViaCache:'none'});
   if(reg.waiting)showUpdate(reg.waiting);
   reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)showUpdate(w)})});
   setInterval(()=>reg.update().catch(()=>{}),15*60*1000);
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
 }catch(e){console.warn('PWA registration failed',e)}
 navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload());
}
function showUpdate(worker){newWorkerWaiting=worker;document.getElementById('updateBtn')?.classList.remove('hidden')}
function applyAppUpdate(){if(newWorkerWaiting)newWorkerWaiting.postMessage('SKIP_WAITING');else location.reload()}

// --- Better stats ---
function sessionLabel(h){return h.mode==='simulator'?'symulator':h.mode==='exam'?'egzamin':'nauka'}
function enhancedStatsHTML(){
 const vals=QUESTIONS.map(q=>state.stats[q.id]).filter(Boolean),attempts=vals.reduce((a,x)=>a+(Number(x.attempts)||0),0),corrects=vals.reduce((a,x)=>a+(Number(x.correct)||0),0),seen=vals.filter(x=>(Number(x.attempts)||0)>0).length;
 const hard=(typeof hardestQuestions761==='function'?hardestQuestions761(10):[]);
 const fav=state.favorites.length, notes=Object.keys(state.notes||{}).length,due=srsDueQuestions().length,mastered=QUESTIONS.filter(q=>masteryFor(q)===1).length,weak=weaknessQuestions().length;
 const exams=state.history.filter(h=>h.mode==='simulator'||h.mode==='exam'),passed=exams.filter(h=>h.pass!==undefined?h.pass:h.pct>=75).length,best=exams.length?Math.max(...exams.map(h=>h.pct)):0;
 let html=`<div class="pro-stats-head"><div><span class="small">✅ Opanowane</span><b>${mastered}/${QUESTIONS.length}</b><span class="small">pełny poziom opanowania</span></div><div><span class="small">🎯 Symulatory zdane</span><b>${passed}/${exams.length}</b><span class="small">najlepszy wynik ${best}%</span></div></div>`;
 html+=`<div class="row"><div class="stat"><span class="small">Łączne odpowiedzi</span><b>${attempts}</b></div><div class="stat"><span class="small">Skuteczność</span><b>${attempts?Math.round(corrects/attempts*100):0}%</b></div><div class="stat"><span class="small">Przerobione</span><b>${seen}/${QUESTIONS.length}</b></div><div class="stat"><span class="small">Słabości</span><b>${weak}</b></div><div class="stat"><span class="small">⭐ Ulubione</span><b>${fav}</b></div><div class="stat"><span class="small">📝 Notatki</span><b>${notes}</b></div></div>`;
 html+=`<div class="readiness-note recommend"><b>🏆 Status modułu</b><span class="small">Opanowanie ${masteryPercent()}% • ${masteryPercent()>=90?'moduł ukończony — puchar odblokowany':'puchar odblokuje się przy 90% opanowania'}</span></div>`;
 html+=`<div class="charts-grid"><div class="chart-card"><h2>📈 Ostatnie wyniki</h2><canvas id="resultsChart" width="800" height="300"></canvas></div><div class="chart-card"><h2>📅 Aktywność 14 dni</h2><canvas id="activityChart" width="800" height="300"></canvas></div></div>`;
 html+=`<h2>Najtrudniejsze pytania</h2>`+(hard.length?hard.map(q=>{const x=state.stats[q.id];return `<div class="history-item" onclick="openQuestionDetail(${q.id})" style="cursor:pointer"><span>Pytanie ${q.id}</span><b>${Math.round(x.correct/x.attempts*100)}% (${x.attempts} ${attemptsWord761(x.attempts)})</b></div>`}).join(''):'<p class="small">Brak danych.</p>');
 html+=`<h2>Historia testów</h2>`+(state.history.length?state.history.map(h=>`<div class="history-item"><span>${new Date(h.date).toLocaleString('pl-PL')} • ${sessionLabel(h)} • ${h.count} ${questionsWord761(h.count)}</span><b>${h.pct}%</b></div>`).join(''):'<p class="small">Brak ukończonych testów.</p>');
 return html;
}
function drawLineChart(canvas,values,labels){
 if(!canvas)return; const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=42;ctx.clearRect(0,0,w,h);const css=getComputedStyle(document.documentElement),fg=css.getPropertyValue('--text').trim()||'#fff',muted=css.getPropertyValue('--muted').trim()||'#999',accent=css.getPropertyValue('--accent').trim()||'#4b8cff';ctx.font='24px sans-serif';ctx.fillStyle=muted;ctx.strokeStyle=muted;ctx.lineWidth=1;
 [0,25,50,75,100].forEach(v=>{const y=h-p-(h-2*p)*v/100;ctx.globalAlpha=.25;ctx.beginPath();ctx.moveTo(p,y);ctx.lineTo(w-p,y);ctx.stroke();ctx.globalAlpha=1;ctx.fillText(v+'%',3,y+8)});
 if(!values.length){ctx.fillStyle=muted;ctx.fillText('Brak danych',p,h/2);return}
 ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.beginPath();values.forEach((v,i)=>{const x=p+(w-2*p)*(values.length===1?.5:i/(values.length-1)),y=h-p-(h-2*p)*v/100;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.fillStyle=accent;values.forEach((v,i)=>{const x=p+(w-2*p)*(values.length===1?.5:i/(values.length-1)),y=h-p-(h-2*p)*v/100;ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill()});
}
function drawBars(canvas,values,labels){
 if(!canvas)return;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=45,max=Math.max(1,...values),css=getComputedStyle(document.documentElement),muted=css.getPropertyValue('--muted').trim()||'#999',accent=css.getPropertyValue('--accent').trim()||'#4b8cff';ctx.clearRect(0,0,w,h);const gap=8,bw=(w-2*p)/Math.max(1,values.length)-gap;ctx.fillStyle=accent;values.forEach((v,i)=>{const bh=(h-2*p)*v/max,x=p+i*(bw+gap),y=h-p-bh;ctx.fillRect(x,y,Math.max(2,bw),bh)});ctx.fillStyle=muted;ctx.font='18px sans-serif';labels.forEach((l,i)=>{if(i%2===0)ctx.fillText(l,p+i*(bw+gap),h-12)})
}
const originalUpdateMachineUI=window.updateMachineUI;
window.updateMachineUI=function(){originalUpdateMachineUI();const bh=document.querySelector('#browser h1');if(bh)bh.textContent=`Baza ${QUESTIONS.length} pytań`;__searchCacheMachine=null;}

const originalShowStats=window.showStats;
window.showStats=function(){hideMainPanels();document.getElementById('stats').classList.remove('hidden');updateBottomNav761();document.getElementById('statsBody').innerHTML=enhancedStatsHTML();requestAnimationFrame(()=>{const hist=[...state.history].reverse().slice(-12);drawLineChart(document.getElementById('resultsChart'),hist.map(h=>h.pct),hist.map(h=>h.date));const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(calendarDayKey(d))}const counts=days.map(d=>state.studyDays.filter(x=>x===d).length);drawBars(document.getElementById('activityChart'),counts,days.map(d=>d.slice(5)))})}

// --- Asystent Nauki 5.2: wyjaśnienia błędów, wskazówki i pułapki ---
function answerText(q,index){return clean(q?.a?.[index] ?? '')}
function learningAssistantData(q,selectedIndex=null){
  const correctIndex=Number(q.correct);
  const correct=answerText(q,correctIndex)||clean(q.correctText||'');
  const selected=(selectedIndex!==null&&selectedIndex!==undefined)?answerText(q,selectedIndex):'';
  const qtxt=clean(q.q);
  const sourceExplanation=clean(q.explanation||'');
  const sourceTip=clean(q.memoryTip||q.memory_tip||'');
  const sourceMistake=clean(q.commonMistake||q.common_mistake||'');

  let short='';
  let technical=sourceExplanation;
  let expanded='';
  let tip=sourceTip;
  let mistake=sourceMistake;

  if(!technical){
    if(/lin(ia|ii|ię|ie).*elektro|przewod.*(kv|v)|napięci/i.test(qtxt)){
      short=`Po ludzku: najpierw sprawdź napięcie linii, a potem dobierz wymaganą bezpieczną odległość. Tu nie warto zgadywać — konkretna wartość decyduje o poprawnej odpowiedzi.`;
      technical=`Technicznie: dla danego zakresu napięcia obowiązuje określona minimalna odległość bezpiecznej pracy. Klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;
      expanded=`Najpierw znajdź w treści napięcie linii, a dopiero potem dopasuj wartość z odpowiedzi. Nie wybieraj odległości „na wyczucie”: w takich pytaniach konkretna wartość jest częścią zasady bezpieczeństwa.`;
      tip=tip||`Napięcie → właściwa odległość. Tu: ${correct}.`;
    }else if(/klin.*odłam|wykop|nasyp|skar(p|py)|odległo/i.test(qtxt)){
      short=`Po ludzku: pytanie sprawdza, gdzie można bezpiecznie ustawić maszynę, żeby grunt lub krawędź wykopu nie stworzyły zagrożenia. Najważniejsze jest, od którego miejsca liczysz wymaganą odległość.`;
      technical=`Technicznie: trzeba zachować warunek bezpiecznego ustawienia maszyny względem wykopu, nasypu lub strefy klina odłamu. Klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;
      expanded=`Przy takich zadaniach najpierw ustal, od którego punktu mierzona jest odległość i czy pytanie dotyczy dna, górnej krawędzi, klina odłamu czy innego elementu. Dopiero potem porównuj liczby z odpowiedzi.`;
      tip=tip||`Zapamiętaj dokładne sformułowanie klucza: ${correct}.`;
    }else if(/pierwsz.*pomoc|poszkod|krwaw|oparze|resuscyt|aed|oddech|tętn|padacz|kręgosłup|zatruc/i.test(qtxt)){
      short=`Po ludzku: wybierz czynność, która najpierw chroni życie poszkodowanego i nie robi mu dodatkowej krzywdy. Nie komplikuj — liczy się właściwa kolejność działania.`;
      technical=`Technicznie: priorytetem jest rozpoznanie bezpośredniego zagrożenia życia i wykonanie właściwej czynności ratunkowej. Klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;
      expanded=`Czytaj pytanie jak krótką sytuację ratunkową: co zagraża bezpośrednio życiu, czego nie wolno robić i jaka czynność jest najpilniejsza. Odpowiedzi zawierające ryzykowne manipulowanie poszkodowanym lub podawanie przypadkowych środków są częstymi pułapkami.`;
      tip=tip||`Najpierw bezpieczeństwo i czynność ratująca życie.`;
    }else if(/olej|silnik|hydraul|ciśn|smar|filtr|płyn|chłodz|paliw/i.test(qtxt)){
      short=`Po ludzku: chodzi o takie obchodzenie się z maszyną, żeby jej nie przegrzać, nie zatrzeć i nie uszkodzić. Sprawdź, czy pytanie mówi o poziomie, temperaturze, ciśnieniu albo jakości płynu czy oleju.`;
      technical=`Technicznie: prawidłowa eksploatacja utrzymuje parametry układu w wymaganym zakresie i ogranicza zużycie lub uszkodzenie podzespołów. Klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;
      expanded=`Zwróć uwagę, czy pytanie dotyczy poziomu, jakości, temperatury, ciśnienia lub kolejności obsługi. W technice drobna różnica w warunku często oznacza zupełnie inną czynność serwisową.`;
      tip=tip||`Eksploatacja: szukaj odpowiedzi bezpiecznej dla maszyny i układu.`;
    }else if(/zabron|dozwol|wolno|należy|powin|obowiąz|może.*prac/i.test(qtxt)){
      short=`Po ludzku: złap słowo, które mówi, czy coś MUSISZ zrobić, MOŻESZ zrobić albo czego NIE WOLNO robić. Jedno takie słowo potrafi odwrócić sens całej odpowiedzi.`;
      technical=`Technicznie: pytanie dotyczy obowiązku, zakazu lub warunku dopuszczenia do pracy. Klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;
      expanded=`W pytaniach regulaminowych nie wystarczy, że odpowiedź „brzmi rozsądnie”. Porównaj dokładnie słowa „należy”, „można”, „nie wolno”, „zawsze”, „tylko gdy” — właśnie na takich różnicach budowane są odpowiedzi egzaminacyjne.`;
      tip=tip||`Czytaj słowa graniczne: należy / wolno / nie wolno / tylko gdy.`;
    }else{
      short=`Po ludzku: nie zapamiętuj, że „tu było B”. Zapamiętaj, o co pytają i jaki sens ma poprawna odpowiedź: „${correct}”.`;
      technical=`Technicznie: poprawna jest odpowiedź ${letter(correctIndex)}: „${correct}”. Powiąż treść pytania z zasadą lub pojęciem, którego dotyczy odpowiedź.`;
      expanded=`Przeczytaj jeszcze raz pytanie bez patrzenia na warianty, nazwij własnymi słowami czego ono dotyczy, a potem zestaw to z poprawną odpowiedzią. To ogranicza zgadywanie po układzie A/B/C.`;
      tip=tip||`Zapamiętaj sens: ${correct}.`;
    }
  }else{
    short=`Po ludzku: ${technical}`;
    expanded=clean(q.explanationLong||q.explanation_long||'')||technical;
  }

  if(!short) short=`Po ludzku: poprawna odpowiedź to „${correct}”. Skup się na sensie pytania i zasadzie, która prowadzi właśnie do tej odpowiedzi.`;
  if(!technical) technical=`Technicznie: klucz wskazuje ${letter(correctIndex)}: „${correct}”.`;

  if(!mistake && selectedIndex!==null && selectedIndex!==undefined && Number(selectedIndex)!==correctIndex){
    mistake=`Wybrałeś ${letter(selectedIndex)}: „${selected}”. Klucz wskazuje ${letter(correctIndex)}. Porównaj oba warianty słowo po słowie — różnica, która wygląda na drobną, często jest właśnie pułapką egzaminacyjną.`;
  }else if(!mistake){
    mistake=`Nie ucz się litery ${letter(correctIndex)}. Ucz się związku: pytanie → „${correct}”.`;
  }

  return {short,technical,expanded,tip,mistake,correct,correctIndex};
}
function learningStatusFor(q){
  const st=state.stats[q.id];
  if(!st)return '';
  const wrong=Number(st.wrong)||0;
  if(wrong>=5)return `<div class="assistant-alert high"><b>🚨 Priorytetowa słabość</b><span>To pytanie było błędne ${wrong}×. System nadaje mu wysoki priorytet w treningu słabości i inteligentnych powtórkach.</span></div>`;
  if(wrong>=3)return `<div class="assistant-alert"><b>🧠 To pytanie wraca</b><span>Błąd ${wrong}×. Po błędzie SRS ustawia je do szybkiej powtórki.</span></div>`;
  return '';
}
function explanationHTML(q,selectedIndex=null,expanded=false){
  const d=learningAssistantData(q,selectedIndex);
  const st=learningStatusFor(q);
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>Asystent Nauki</b><span class="small">Wyjaśnienie działa także offline</span></div></div>
    <div class="assistant-correct"><span>✅ Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section"><b>💡 Dlaczego?</b><p>${escapeHtml(d.short)}</p></div>
    <div class="assistant-section assistant-technical"><b>⚙️ Technicznie</b><p>${escapeHtml(d.technical)}</p></div>
    ${expanded?`<div class="assistant-section assistant-more"><b>📖 Rozszerzenie</b><p>${escapeHtml(d.expanded)}</p></div>
    <div class="assistant-section memory-tip"><b>🧠 Zapamiętaj</b><p>${escapeHtml(d.tip)}</p></div>
    <div class="assistant-section common-mistake"><b>⚠️ Pułapka</b><p>${escapeHtml(d.mistake)}</p></div>`:''}
    ${st}
    <div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'📖 Więcej'}</button></div>`;
}
function showExplanation(id,selectedIndex=null,expanded=false){
  const q=QUESTIONS.find(x=>x.id===id);if(!q)return;
  // 7.6.1: #explainBox z podglądu pytania zostaje w ukrytym panelu Bazy.
  // W sesji wyjaśnienie musi trafić do #feedback, inaczej klik „Dlaczego
  // inne są złe?” wyglądał na brak reakcji.
  const quizVisible=!document.getElementById('quiz')?.classList.contains('hidden');
  const detailVisible=!document.getElementById('questionDetail')?.classList.contains('hidden');
  const target=quizVisible?document.getElementById('feedback'):(detailVisible?document.getElementById('explainBox'):document.getElementById('feedback')||document.getElementById('explainBox'));
  if(!target)return;
  target.className='feedback explain-box learning-assistant';
  target.style.display='block';
  target.innerHTML=explanationHTML(q,selectedIndex,expanded);
  if(expanded)target.scrollIntoView({behavior:'smooth',block:'nearest'});
}
const originalOpenQuestionDetail=window.openQuestionDetail;
window.openQuestionDetail=function(id){
  originalOpenQuestionDetail(id);
  const q=QUESTIONS.find(x=>x.id===id),panel=document.getElementById('questionDetail');if(!panel||!q)return;
  const isFav=state.favorites.includes(id);
  panel.insertAdjacentHTML('beforeend',`<div id="explainBox" class="feedback explain-box learning-assistant" style="display:none"></div><div class="row" style="margin-top:10px"><button class="secondary" onclick="toggleDetailFavorite(${id})">${isFav?'★ Usuń z ulubionych':'☆ Dodaj do ulubionych'}</button><button class="secondary" onclick="showExplanation(${id})">🧠 Asystent Nauki (pokazuje poprawną odpowiedź)</button></div>`);
}
function toggleDetailFavorite(id){const i=state.favorites.indexOf(id);if(i>=0)state.favorites.splice(i,1);else state.favorites.push(id);saveState();openQuestionDetail(id)}

// Po odpowiedzi: przy błędzie asystent rozwija się automatycznie, przy poprawnej zostaje przycisk „Dlaczego?”.
// 5.3: efekt jest rejestrowany w jednym pipeline odpowiedzi zamiast nadpisywać choose().
addAnswerEffect(({item,idx,isGood})=>{
  const fb=document.getElementById('feedback');if(!item||!fb)return;
  if(isGood){
    if(!document.getElementById('learnExplainBtn'))fb.insertAdjacentHTML('beforeend',`<div><button id="learnExplainBtn" class="secondary mini-btn" onclick="showExplanation(${item.id},${idx})">🧠 Dlaczego?</button></div>`);
  }else{
    fb.className='feedback bad learning-assistant';
    fb.innerHTML=explanationHTML(item,idx,false);
  }
});

// --- Cloud sync using a private GitHub Gist ---
function syncConfig(){return {token:localStorage.getItem('udt_gist_token')||'',gistId:localStorage.getItem('udt_gist_id')||''}}
function fillSyncConfig(){const c=syncConfig();const t=document.getElementById('gistToken'),g=document.getElementById('gistId');if(t)t.value=c.token;if(g)g.value=c.gistId}
function saveSyncConfig(){const t=document.getElementById('gistToken')?.value.trim()||'',g=document.getElementById('gistId')?.value.trim()||'';if(t)localStorage.setItem('udt_gist_token',t);else localStorage.removeItem('udt_gist_token');if(g)localStorage.setItem('udt_gist_id',g);else localStorage.removeItem('udt_gist_id');setSyncStatus('Ustawienia synchronizacji zapisane.','good')}
function setSyncStatus(msg,type=''){const b=document.getElementById('syncStatus');if(!b)return;b.className='feedback '+type;b.style.display='block';b.textContent=msg}
function clearSyncToken(){localStorage.removeItem('udt_gist_token');const t=document.getElementById('gistToken');if(t)t.value='';setSyncStatus('Token usunięty z tej przeglądarki.','good')}
function showSyncPanel(){saveCurrentNote?.(true);hideMainPanels();document.getElementById('syncPanel').classList.remove('hidden');fillSyncConfig()}
function allProgressPayload(){const data={version:UDT_VERSION,exportedAt:new Date().toISOString(),activeMachine,modules:{}};for(const [id,m] of Object.entries(MACHINE_META)){try{data.modules[id]=JSON.parse(localStorage.getItem(m.key)||'null')||defaultState()}catch{data.modules[id]=defaultState()}}return data}
async function githubReq(path,opts={}){const token=document.getElementById('gistToken')?.value.trim()||syncConfig().token;if(!token)throw new Error('Najpierw wpisz token GitHub z uprawnieniem gist.');const r=await fetch('https://api.github.com'+path,{...opts,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json',...(opts.headers||{})}});if(!r.ok)throw new Error(`GitHub: ${r.status} ${await r.text()}`);return r.json()}
async function cloudPush(){try{saveSyncConfig();setSyncStatus('Wysyłam postępy…');const payload=JSON.stringify(allProgressPayload());let id=document.getElementById('gistId').value.trim();let res;if(id)res=await githubReq('/gists/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({files:{'udt-trainer-progress.json':{content:payload}}})});else{res=await githubReq('/gists',{method:'POST',body:JSON.stringify({description:'UDT Trainer — prywatna synchronizacja postępów',public:false,files:{'udt-trainer-progress.json':{content:payload}}})});id=res.id;document.getElementById('gistId').value=id;localStorage.setItem('udt_gist_id',id)}setSyncStatus('✅ Postępy wysłane do prywatnego Gista.','good')}catch(e){setSyncStatus('❌ '+e.message,'bad')}}
async function cloudPull(){try{saveSyncConfig();const id=document.getElementById('gistId').value.trim();if(!id)throw new Error('Brak ID Gista. Najpierw wykonaj wysyłanie albo wpisz jego ID.');setSyncStatus('Pobieram postępy…');const res=await githubReq('/gists/'+encodeURIComponent(id));const f=res.files?.['udt-trainer-progress.json'];if(!f)throw new Error('W Giście nie ma pliku udt-trainer-progress.json.');const data=JSON.parse(f.content);if(!data.modules||typeof data.modules!=='object')throw new Error('Nieprawidłowy format kopii.');const validIds=Object.keys(data.modules).filter(mid=>MACHINE_META[mid]&&data.modules[mid]&&typeof data.modules[mid]==='object'&&data.modules[mid].stats&&typeof data.modules[mid].stats==='object');if(!validIds.length)throw new Error('Kopia z Gista nie zawiera poprawnych modułów.');if(!confirm('Pobranie z Gista nadpisze postęp modułów: '+validIds.join(', ')+'. Najpierw zrobię migawkę bezpieczeństwa. Kontynuować?')){setSyncStatus('Anulowano pobieranie z Gista.');return}if(typeof superSnapshot==='function')superSnapshot(true);for(const mid of validIds){localStorage.setItem(MACHINE_META[mid].key,JSON.stringify(data.modules[mid]))}if(data.activeMachine&&MACHINE_META[data.activeMachine])localStorage.setItem('udt_active_machine',data.activeMachine);state=loadState();updateDashboard();updatePoolInfo();setSyncStatus('✅ Postępy pobrane. Odświeżam aplikację…','good');setTimeout(()=>location.reload(),700)}catch(e){setSyncStatus('❌ '+e.message,'bad')}}

// preserve sync panel when hiding main panels
const originalHideMainPanels=window.hideMainPanels;
window.hideMainPanels=function(){originalHideMainPanels();document.getElementById('syncPanel')?.classList.add('hidden')}
const originalBackToMenu=window.backToMenu;
window.backToMenu=function(){document.getElementById('syncPanel')?.classList.add('hidden');originalBackToMenu()}

// Search keyboard shortcut and faster normalized cache
let __searchCacheMachine=null,__searchCache=[];
function buildSearchCache(){if(__searchCacheMachine===activeMachine&&__searchCache.length===QUESTIONS.length)return;__searchCacheMachine=activeMachine;__searchCache=QUESTIONS.map(q=>({q,text:(String(q.id)+' '+clean(q.q)+' '+q.a.map(clean).join(' ')).toLowerCase()}))}
const originalRenderQuestionBrowser=window.renderQuestionBrowser;
// 7.6.3: lista bazy bez ucinania do 300 — porcje po 100 z przyciskami
// „Pokaż więcej” / „Pokaż wszystkie”, licznik „Pokazano X z Y”.
// Filtr „W trakcie” = status 'learning' z questionStatus() (żółta kropka).
let __browserLimit=100,__browserKey='';
window.renderQuestionBrowser=function(more){buildSearchCache();const inp=document.getElementById('questionSearch'),sel=document.getElementById('questionStatus');if(!inp||!sel)return;const term=clean(inp.value).toLowerCase(),status=sel.value,key=activeMachine+'|'+status+'|'+term;if(key!==__browserKey){__browserKey=key;__browserLimit=100}if(more==='all')__browserLimit=Infinity;else if(more)__browserLimit+=200;let list=__searchCache.filter(x=>!term||x.text.includes(term)).map(x=>x.q);if(status==='notes')list=list.filter(q=>state.notes[q.id]);else if(status==='favorites')list=list.filter(q=>state.favorites.includes(q.id));else if(status!=='all')list=list.filter(q=>questionStatus(q)===status);const shown=Math.min(__browserLimit,list.length);const rows=list.slice(0,shown).map(q=>{const st=questionStatus(q),x=state.stats[q.id],score=x&&(Number(x.attempts)||0)>0?`${Math.round(x.correct/x.attempts*100)}%`:'—';return `<div class="q-row" onclick="openQuestionDetail(${q.id})"><span class="q-dot ${st}"></span><div class="q-preview"><b>${state.favorites.includes(q.id)?'★ ':''}Pytanie ${q.id}${state.notes[q.id]?' 📝':''}</b><span>${escapeHtml(clean(q.q))}</span></div><b>${score}</b></div>`}).join('');let foot='';if(!list.length)foot='<p class="small">Brak pytań dla tego wyszukiwania i statusu.</p>';else if(shown<list.length)foot=`<p class="small">Pokazano ${shown} z ${list.length} wyników.</p><div class="row"><button class="secondary" onclick="renderQuestionBrowser(true)">Pokaż więcej (zostało ${list.length-shown})</button><button class="secondary" onclick="renderQuestionBrowser('all')">Pokaż wszystkie ${list.length}</button></div>`;else foot=`<p class="small">Pokazano wszystkie ${list.length} wyników.</p>`;document.getElementById('questionList').innerHTML=rows+foot}

document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showQuestionBrowser();setTimeout(()=>document.getElementById('questionSearch')?.focus(),0)}});

window.addEventListener('DOMContentLoaded',()=>{ensureEnhancementUI();updateNetworkBadge();registerPWA();document.title=`UDT Trainer ${UDT_VERSION} Multi — trener operatora`;const h=document.getElementById('appTitle');if(h)h.textContent=`UDT Trainer ${UDT_VERSION} Multi`;const foot=document.querySelector('.footer');if(foot)foot.textContent=`UDT Trainer ${UDT_VERSION} Multi — PWA offline z automatycznymi aktualizacjami. Dane modułów są zapisywane osobno.`;});

// === 6.1.0: wspólny Mentor + wyjaśnienia „O co tu chodzi?” ===
const UDT_MENTOR_VERSION='6.1.1';

function mentorCategory(text=''){
  const t=clean(text).toLowerCase();
  const rules=[
    ['Procedury awaryjne',/pożar|awari|wypad|ewaku|ratunk|zagroż|alarm|wyciek/],
    ['Pierwsza pomoc',/pierwsz.*pomoc|poszkod|krwaw|oparze|resuscyt|aed|oddech|tętn|padacz|kręgosłup/],
    ['Hydraulika i smarowanie',/hydraul|olej|smar|ciśn|siłownik|przewod.*hyd/],
    ['Silnik i chłodzenie',/silnik|chłodz|filtr.*powiet|paliw|temperatur/],
    ['Stateczność i podłoże',/statecz|podpor|grunt|skar[pb]|wykop|nasyp|klin.*odłam|przewró/],
    ['Osprzęt i zawiesia',/zawies|hak|lina|łańcuch|trawers|ładun|udźwig|osprzęt/],
    ['Energia elektryczna',/elektr|napięci|linia.*napowiet|przewod.*kv|poraż/],
    ['BHP i organizacja pracy',/bhp|zabron|dozwol|wolno|należy|powin|obowiąz|stref|sygnalist/],
    ['Podwozie i jazda',/podwoz|gąsien|opon|koł|jazd|hamul|droga/],
    ['Dokumentacja i dozór',/dokument|instrukcj|udt|wit|zaświadc|uprawn|dziennik|przegląd/]
  ];
  return (rules.find(([,r])=>r.test(t))||['Pozostałe'])[0];
}
// === 7.6.1: mała pula działu nie wygrywa rankingu słabości ===
// Klasyfikacja mentorCategory jest wspólna dla modułów, więc w module, w którym
// dany temat prawie nie występuje (np. „Hydraulika i smarowanie” u żurawi
// wieżowych: 1 pytanie z 949, bo żurawie są głównie elektryczne), skuteczność
// z 1 pytania nie jest rzetelną miarą słabości. Działy z pulą <5 pytań w danym
// module są pomijane przy wyborze najsłabszego działu (Mentor, gotowość/Start,
// plan dnia, panel Działów, plan do egzaminu), ale nadal istnieją w panelu
// Działów z oznaczeniem „mała pula” i działającą sesją ograniczoną do puli.
// Gdy żaden dział z sensowną pulą nie ma min. 2 prób, obowiązuje dotychczasowe
// zachowanie awaryjne (wybór spośród wszystkich działów z min. 2 próbami).
const UDT_MIN_DEPARTMENT_POOL=5;
function departmentPoolSize761(x){return Number(x?.total??x?.questions)||0}
function isSmallDepartment761(x){const n=departmentPoolSize761(x);return n>0&&n<UDT_MIN_DEPARTMENT_POOL}
function weakestCats761(cats){
  // Dział ze 100% skuteczności i bez błędów nie jest najsłabszy.
  const eligible=(cats||[]).filter(x=>x.attempts>=2&&(Number(x.wrong)||0)>0&&Number(x.pct)<100);
  const sensible=eligible.filter(x=>!isSmallDepartment761(x));
  return sensible.length?sensible:eligible;
}
function mentorStoredState(machineId){
  const m=MACHINE_META[machineId];if(!m)return defaultState();
  try{return migrateLegacySRS({...defaultState(),...JSON.parse(localStorage.getItem(m.key)||'{}')})}catch{return defaultState()}
}
function mentorTheorySummary(machineId=activeMachine){
  const m=MACHINE_META[machineId]||MACHINE_META[activeMachine];
  const st=machineId===activeMachine?state:mentorStoredState(machineId);const categories={},poolTotals={};let totalAttempts=0,totalCorrect=0,totalSeen=0;
  m.questions.forEach(q=>{
    const cat=mentorCategory(q.q);poolTotals[cat]=(poolTotals[cat]||0)+1;
    const qs=st.stats?.[q.id];if(!qs?.attempts)return;
    totalSeen++;totalAttempts+=Number(qs.attempts)||0;totalCorrect+=Number(qs.correct)||0;
    const c=categories[cat]||(categories[cat]={attempts:0,correct:0,wrong:0,questions:0});
    c.attempts+=Number(qs.attempts)||0;c.correct+=Number(qs.correct)||0;c.wrong+=Number(qs.wrong)||0;c.questions++;
  });
  // total = cała pula działu w module (nie tylko przerobione pytania: questions),
  // smallPool = pula <5 pytań (7.6.1: taki dział nie jest „najsłabszy”).
  const cats=Object.entries(categories).map(([name,x])=>{const total=poolTotals[name]||0;return {name,...x,total,smallPool:total>0&&total<UDT_MIN_DEPARTMENT_POOL,pct:x.attempts?Math.round(x.correct/x.attempts*100):0}}).sort((a,b)=>a.pct-b.pct||b.wrong-a.wrong);
  const module={id:machineId,name:m.name,attempts:totalAttempts,correct:totalCorrect,seen:totalSeen,total:m.questions.length,pct:totalAttempts?Math.round(totalCorrect/totalAttempts*100):0};
  return {machineId,module,modules:[module],cats,totalAttempts,totalCorrect,totalSeen,totalQuestions:m.questions.length,pct:module.pct};
}
function mentorAcademySummary(machineId=activeMachine){
  if(!['excavators','backhoes','cranes'].includes(machineId))return {oralAttempts:0,oralWrong:0,oralKnown:0,techKnown:0,techRepeat:0,gamesPlayed:0,gamesPct:0,examCount:0,examPct:0,otcKnown:0,simPassed:0};
  const st=mentorStoredState(machineId);let oralAttempts=0,oralWrong=0,oralKnown=0;
  (ORAL_TASKS[machineId]||[]).forEach(t=>{const x=st.stats?.[t.id];oralAttempts+=Number(x?.attempts)||0;oralWrong+=Number(x?.wrong)||0;if(x?.oralMastery==='known')oralKnown++});
  const data=(typeof loadAcademyDataForMachine==='function'?loadAcademyDataForMachine(machineId):academyData)||{};
  const tech=Object.values(data.tech||{}),techKnown=tech.filter(x=>x.status==='known').length,techRepeat=tech.filter(x=>x.status==='repeat').length;
  const games=data.games||{played:0,correct:0};const exams=data.history||[];
  const sims=(st.history||[]).filter(h=>h.mode==='simulator');
  const otcKnown=machineId==='cranes'?Object.entries(st.stats||{}).filter(([k,x])=>k.startsWith('otc:cranes:')&&x.otcMastery==='known').length:0;
  return {oralAttempts,oralWrong,oralKnown,techKnown,techRepeat,gamesPlayed:Number(games.played)||0,gamesPct:games.played?Math.round(games.correct/games.played*100):0,examCount:exams.length,examPct:exams.length?Math.round(exams.reduce((a,x)=>a+(Number(x.score)||0),0)/exams.length):0,otcKnown,simPassed:sims.filter(h=>h.pass).length};
}
function mentorReadiness(theory,academy){
  // 7.6.1: wygładzona gotowość. Skuteczność z małej próby jest ściągana
  // ku 50% (prior 20 odpowiedzi), więc 2 odpowiedzi nie robią skoku
  // 0% -> 35%, a jeden błąd nie ucina kilkunastu punktów.
  const attempts=Number(theory.totalAttempts)||0,correct=Number(theory.totalCorrect)||0;
  const theoryCoverage=theory.totalQuestions?theory.totalSeen/theory.totalQuestions*100:0;
  const theoryQuality=attempts?(correct+10)/(attempts+20)*100:0;
  const coverageFactor=Math.min(1,theory.totalSeen/60);
  const practicalSignals=Math.min(100,(academy.oralAttempts||0)*2+(academy.techKnown||0)*8+(academy.gamesPlayed||0)*.7+(academy.examCount||0)*10+(academy.otcKnown||0)*3+(academy.simPassed||0)*8);
  const raw=theoryCoverage*.35+theoryQuality*.35*coverageFactor+practicalSignals*.30;
  return Math.max(0,Math.min(100,Math.round(raw)));
}
function mentorPlan(theory,academy){
  const plan=[];const weakest=weakestCats761(theory.cats).slice(0,3);
  weakest.forEach((x,i)=>plan.push({icon:'📖',title:`${i===0?'Priorytet: ':''}${x.name}`,detail:`Skuteczność ${x.pct}% • ${x.wrong} ${errorsWord761(x.wrong)}. Zrób 8–12 pytań z tego obszaru.`,action:`mentorStartTheory('${x.name.replace(/'/g,"\\'")}')`,label:'Rozpocznij teorię'}));
  if(academy.oralAttempts===0||academy.oralWrong>0)plan.push({icon:'🎙️',title:'Jedno zadanie obsługowe',detail:academy.oralWrong?`W odpowiedziach ustnych zapisano ${academy.oralWrong} błędów.`:'Zbuduj pierwsze dane z odpowiedzi ustnej.',action:'mentorStartOral()',label:'Trening ustny'});
  if(academy.techKnown===0||academy.techRepeat>0)plan.push({icon:'🚜',title:'Jedno zadanie technologiczne',detail:academy.techRepeat?`${academy.techRepeat} zadań oznaczono do powtórki.`:'Przejdź jeden pełny schemat technologiczny.',action:'mentorStartTechnology()',label:'Technologia'});
  if(academy.gamesPlayed<5||academy.gamesPct<75)plan.push({icon:'🎮',title:'5 rund proceduralnych',detail:`Skuteczność gier: ${academy.gamesPct}%.`,action:'mentorStartGames()',label:'Gry'});
  return plan.slice(0,5);
}
function ensureUnifiedMentorUI(){
  const dash=document.querySelector('.dashboard-actions');
  if(dash&&!document.getElementById('unifiedMentorBtn'))dash.insertAdjacentHTML('afterbegin','<button id="unifiedMentorBtn" class="mentor-primary" onclick="showUnifiedMentor()">🧠 Mentor</button>');
  if(!document.getElementById('mentorPanel')){
    const el=document.createElement('div');el.id='mentorPanel';el.className='card hidden mentor-shell';el.innerHTML='<div class="toolbar"><div><h1>🧠 Mentor</h1><div class="small">Plan wyłącznie dla aktualnie wybranego modułu.</div></div><button class="secondary" onclick="backToMenu()">Zamknij</button></div><div id="mentorBody"></div>';
    document.querySelector('.app').insertBefore(el,document.querySelector('.footer'));
  }
}
function showUnifiedMentor(){
  ensureUnifiedMentorUI();hideMainPanels();document.getElementById('mentorPanel').classList.remove('hidden');
  const theory=mentorTheorySummary(),academy=mentorAcademySummary(),ready=mentorReadiness(theory,academy),plan=mentorPlan(theory,academy),weak=weakestCats761(theory.cats).slice(0,5);
  document.getElementById('mentorBody').innerHTML=`
  <div class="mentor-readiness"><div><span>GOTOWOŚĆ DO EGZAMINU</span><b>${ready}%</b><p>${ready>=85?'Bardzo dobra baza. Teraz utrwal słabe punkty i praktykę.':ready>=60?'Jesteś w połowie drogi — największy wzrost da trening ukierunkowany.':'Najpierw zbuduj regularność i przerób większą część materiału.'}</p></div><div class="readiness-ring" style="--p:${ready}">${ready}%</div></div>
  <div class="mentor-overview"><div><b>${theory.pct}%</b><span>teoria ABC</span></div><div><b>${theory.totalSeen}/${theory.totalQuestions}</b><span>pytań poznanych</span></div><div><b>${academy.oralKnown}</b><span>obsługa: umiem</span></div><div><b>${academy.techKnown}</b><span>technologia: umiem</span></div><div><b>${academy.gamesPct}%</b><span>gry</span></div><div><b>${academy.examPct}%</b><span>egzaminy 1:1</span></div></div>
  <div class="mentor-card"><h2>Dzisiejszy plan</h2>${plan.length?plan.map((x,i)=>`<div class="mentor-action"><span>${x.icon}</span><div><b>${i+1}. ${escapeHtml(x.title)}</b><small>${escapeHtml(x.detail)}</small></div><button onclick="${x.action}">${x.label}</button></div>`).join(''):'<p>Brak danych. Rozwiąż pierwszą sesję, aby Mentor przestał wróżyć z fusów.</p>'}</div>
  <div class="mentor-card"><h2>Najsłabsze działy teorii</h2>${weak.length?weak.map(x=>`<div class="mentor-skill"><div><b>${escapeHtml(x.name)}</b><span>${x.total||x.questions} pytań w dziale • ${x.wrong} ${errorsWord761(x.wrong)}</span></div><strong>${x.pct}%</strong><div class="mini-progress"><div style="width:${x.pct}%"></div></div></div>`).join(''):'<p class="small">Za mało odpowiedzi do analizy działów.</p>'}</div>
  <div class="mentor-card"><h2>Aktualny moduł</h2><div class="history-item"><span>${escapeHtml(theory.module.name)} • ${theory.module.seen}/${theory.module.total}</span><b>${theory.module.attempts?theory.module.pct+'%':'brak danych'}</b></div></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
}
function mentorStartTheory(category,count=8){
  const list=mentorQuestionsForCategory(activeMachine,category);const target=Math.max(1,Number(count)||8);backToMenu();document.getElementById('mode').value='learn';document.getElementById('count').value=Math.min(target,Math.max(1,list.length));if(list.length)startNew(list.slice(0,target));else{document.getElementById('source').value='weaknesses';document.getElementById('count').value=Math.min(target,QUESTIONS.length);startNew()}
}
function mentorStartHomeTheory(){
  const target=8,theory=mentorTheorySummary(),plan=ensureHomePlan(theory);
  // Sesja Planu dnia jest powiązana z konkretnym modułem i zamrożonym działem.
  sessionStorage.setItem('udt_home_theory_session',JSON.stringify({machineId:activeMachine,target,category:plan.theoryCategory||null,startedAt:Date.now()}));
  if(plan.theoryCategory){mentorStartTheory(plan.theoryCategory,target);return}
  backToMenu();document.getElementById('mode').value='learn';
  const list=smartSrsPool(target);
  document.getElementById('count').value=Math.min(target,Math.max(1,list.length));
  if(list.length)startNew(list.slice(0,target));else{sessionStorage.removeItem('udt_home_theory_session');showSessionSetup()}
}
function mentorStartOral(){if(!academySupported()){alert('Trening obsługowy nie jest dostępny dla tego modułu.');return}backToMenu();showOralSetup()}
function mentorStartTechnology(){
  if(!academySupported()){alert('Technologia nie jest dostępna dla tego modułu.');return}
  showAcademy();showTechnologyModule();
}
function mentorStartGames(){if(!academySupported()){alert('Gry proceduralne nie są dostępne dla tego modułu.');return}showAcademy();showAcademyGames()}

// Mentor Akademii korzysta od teraz z tego samego silnika.
window.showAcademyMentor=function(){showUnifiedMentor()};

const _mentorBackToMenu=window.backToMenu;
window.backToMenu=function(){document.getElementById('mentorPanel')?.classList.add('hidden');_mentorBackToMenu()};

function explanationRule(q,correct){
  const t=clean(q.q).toLowerCase();
  if(/pożar|zapali|pali się/.test(t))return {human:'Najpierw zatrzymaj rozwój zagrożenia: unieruchom maszynę, opuść osprzęt, wyłącz napęd i dopiero wtedy gaś albo ewakuuj się — zależnie od sytuacji.',principle:'W awarii obowiązuje kolejność: bezpieczeństwo ludzi → bezpieczny stan maszyny → ograniczenie skutków.',practice:'Maszyna pozostawiona z pracującym silnikiem lub podniesionym osprzętem może powiększyć pożar albo stworzyć drugie zagrożenie.'};
  if(/pierwsz.*pomoc|poszkod|resuscyt|aed|krwaw|oparze/.test(t))return {human:'Wybierz działanie, które najpierw chroni życie i nie pogarsza stanu poszkodowanego.',principle:'Najpierw bezpieczeństwo miejsca, potem ocena funkcji życiowych i czynność o najwyższym priorytecie.',practice:'Nie wykonuj efektownych, ale ryzykownych czynności, zanim nie rozpoznasz bezpośredniego zagrożenia życia.'};
  if(/hydraul|olej|smar|filtr|chłodz|paliw|ciśn/.test(t))return {human:'Pytanie sprawdza, jak utrzymać układ w prawidłowych warunkach i nie doprowadzić do jego uszkodzenia.',principle:'Kontrola techniczna zawsze łączy właściwe warunki pomiaru, prawidłowy parametr i reakcję na nieprawidłowość.',practice:'Ten sam odczyt wykonany na pochyłości, gorącym układzie albo przy złym położeniu osprzętu może być fałszywy.'};
  if(/statecz|podpor|grunt|wykop|skar[pb]|klin.*odłam/.test(t))return {human:'Chodzi o takie ustawienie maszyny, żeby grunt wytrzymał obciążenie, a maszyna nie straciła stateczności.',principle:'Stateczność zależy od podłoża, położenia środka ciężkości, wysięgu, obciążenia i prawidłowego podparcia.',practice:'Nawet poprawna masa ładunku nie gwarantuje bezpieczeństwa, gdy maszyna stoi za blisko krawędzi albo na słabym gruncie.'};
  if(/linia.*elektro|napięci|poraż|przewod.*kv/.test(t))return {human:'Najpierw rozpoznaj napięcie i strefę zagrożenia, a potem dobierz wymaganą odległość.',principle:'Przy energii elektrycznej nie działa „na oko” — odległości i procedury wynikają z napięcia oraz przepisów.',practice:'Do porażenia może dojść także bez bezpośredniego dotknięcia przewodu.'};
  if(/zawies|hak|lina|łańcuch|udźwig|ładun/.test(t))return {human:'Sprawdź, czy element ma odpowiedni udźwig, jest prawidłowo dobrany i nie ma uszkodzeń wyłączających go z użycia.',principle:'Bezpieczne podnoszenie wymaga zgodności masy, konfiguracji, udźwigu i stanu wszystkich elementów drogi obciążenia.',practice:'Najsłabszy element zestawu ogranicza bezpieczeństwo całej operacji.'};
  if(/zabron|dozwol|wolno|należy|powin|obowiąz/.test(t))return {human:'Znajdź słowo rozstrzygające: „należy”, „można”, „nie wolno” albo „tylko gdy”.',principle:'W pytaniach normatywnych drobna zmiana warunku zmienia odpowiedź z poprawnej na błędną.',practice:'Nie wybieraj odpowiedzi dlatego, że brzmi rozsądnie — musi dokładnie spełniać warunek z pytania.'};
  return {human:`Sednem jest zasada zawarta w odpowiedzi: „${correct}”. Powiedz ją własnymi słowami, zamiast zapamiętywać literę.`,principle:'Poprawna odpowiedź musi jednocześnie pasować do wszystkich warunków pytania; odpowiedź częściowo prawdziwa nadal jest błędna.',practice:'Najpierw nazwij temat pytania jednym zdaniem, dopiero potem porównuj warianty.'};
}
function richerExplanationData(q,selectedIndex=null){
  const base=learningAssistantData(q,selectedIndex),r=explanationRule(q,base.correct);
  const distractors=(q.a||[]).map((a,i)=>({i,text:answerText(q,i),correct:i===base.correctIndex}));
  return {...base,human:r.human,principle:r.principle,practice:r.practice,distractors};
}
window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=richerExplanationData(q,selectedIndex),st=learningStatusFor(q);
  const alternatives=d.distractors.map(x=>`<li class="${x.correct?'goodText':''}"><b>${letter(x.i)}.</b> ${escapeHtml(x.text)} — ${x.correct?'spełnia warunek pytania.':'nie spełnia całego warunku albo pomija kluczową zasadę.'}</li>`).join('');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>O co tu chodzi?</b><span class="small">Wyjaśnienie i Mentor działają offline</span></div></div>
    <div class="assistant-correct"><span>📖 Oficjalnie</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>🙂 Po ludzku</b><p>${escapeHtml(d.human)}</p></div>
    <div class="assistant-section"><b>🧠 Zasada</b><p>${escapeHtml(d.principle)}</p></div>
    <div class="assistant-section assistant-technical"><b>⚙️ Technicznie</b><p>${escapeHtml(d.technical)}</p></div>
    ${expanded?`<div class="assistant-section assistant-more"><b>🚜 Przykład z praktyki</b><p>${escapeHtml(d.practice)}</p></div>
    <div class="assistant-section"><b>❌ Dlaczego pozostałe odpadają?</b><ul class="answer-reasons">${alternatives}</ul></div>
    <div class="assistant-section memory-tip"><b>📋 Co zapamiętać</b><p>${escapeHtml(d.tip)}</p></div>
    <div class="assistant-section common-mistake"><b>⚠️ Pułapka egzaminatora</b><p>${escapeHtml(d.mistake)}</p></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'📖 Pełne wyjaśnienie'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};

// === 7.1.0: zwięzłe wyjaśnienia, które uczą zamiast wypełniać kafelki ===
// Ta warstwa celowo zastępuje wcześniejsze, szerokie szablony. Nie wymusza
// „zasady działania” ani „przykładu” tam, gdzie pytanie dotyczy prawa,
// dokumentów, montażu, wykresu udźwigu lub definicji.
// 7.6.2: klasyfikacja po treści PYTANIA, nie po odpowiedziach — wcześniej
// jedno słowo w błędnym wariancie (np. „lina”, „olej”, „ładunek”) wrzucało
// pytanie do złego działu i doklejało wyjaśnienie o czym innym (pyt. 352).
const LEARNING_DOMAINS=[
  ['mechanisms',/mechanizm (obrotu|jazdy|podnoszenia|wodzenia|zmiany|opuszczania)|wodzak|zerwan\w* liny|przelinowani/i],
  ['earthworks',/klin odłamu|wykop|nasyp|skarp|urobek|zagęszcz|plantow|profilow|zasyp|humus|niwelacj|odwodnieni|kąt stoku/i],
  ['safety',/pierwsz\w* pomoc|poszkodowan|\baed\b|defibrylator|krwawieni|oparzeni|kręgosłup|pożar|gaśnic|środk\w+ gaśnicz|wypadek przy pracy|\brops\b|\bfops\b/i],
  ['electric',/lini\w+ (elektro)?energetyczn|napięci\w* znamionow|porażeni|przewodów|stref\w+ niebezpieczn\w+ pod/i],
  ['dozor',/doz[oó]r|\budt\b|badani[ea] (?:okres|odbior|doraź)|decyzj\w* zezwalając|zaświadczeni\w* kwalifikacyjn|dziennik konserwacji|rozporządzeni/i],
  ['load',/diagram\w* udźwigu|wykres\w* udźwigu|tabel\w* udźwigu|udźwig|ogranicznik obciążenia|moment (?:ustal|wywrac|obciążenia)|statecznoś/i],
  ['rigging',/zawiesi|hakow|podwieszeni|kąt rozwarcia|cięgn|trawers|chwytnik/i],
  ['mounting',/montaż|demontaż|kotw|fundament|balast|przeciwwag|klatkowani|stacjonarn|szybkomont|kleszcze wiatrowe/i],
  ['weather',/wiatr|burz|wyładowani\w* atmosferyczn|oblodzeni|wolnowiatrow/i],
  ['documents',/instrukcj|\bibwr\b|\bbioz\b|dziennik|księg|protokół|deklaracj|tabliczk\w* znamionow/i],
  ['hydraulic',/hydraul|rozdzielacz|siłownik|zawór (przelew|bezpieczeństwa|zwrotny)/i],
  ['mechanics',/przekład|zwolnic|hamul|silnik|sworzeń|tulej|łożysk|sprzęgł|rozrząd|akumulator|alternator|rozrusznik|chłodnic/i],
  ['operation',/obsług\w* (codzienn|techniczn)|oględzin|przed rozpoczęciem pracy|usterk|niesprawn|odmówi\w* (podjęcia|uruchomienia)|smarowani|poziom oleju/i],
  ['safety',/zabronion|nie wolno|niedopuszczaln|stref\w+ (pracy|niebezpieczn)|osób nieupoważnionych/i]
];

const DOMAIN_LABELS={
  dozor:['📜','Przepisy i dozór'],documents:['📋','Dokumentacja'],mounting:['🏗️','Montaż żurawia'],
  load:['📈','Udźwig i stateczność'],rigging:['🪝','Ładunek i zawiesia'],electric:['⚡','Elektryka'],
  weather:['🌬️','Warunki pracy'],hydraulic:['💧','Hydraulika'],safety:['🦺','Bezpieczeństwo'],
  operation:['🔍','Obsługa i kontrola'],earthworks:['⛏️','Roboty ziemne'],mechanics:['⚙️','Budowa maszyny'],
  definition:['📖','Pojęcie i definicja'],mechanisms:['⚙️','Mechanizmy żurawia']
};

function learningDomain(q){
  const stem=clean(q.q);
  const hit=LEARNING_DOMAINS.find(([,rx])=>rx.test(stem));
  if(hit)return hit[0];
  const correct=clean(answerText(q,Number(q.correct)));
  return (LEARNING_DOMAINS.find(([,rx])=>rx.test(correct))||['definition'])[0];
}

function stripAnswerMeta(text=''){
  return clean(text).replace(/[.;,:]+$/,'');
}

function questionLead(q){
  return clean(q.q).replace(/[?:.]+$/,'').replace(/\s+/g,' ');
}

function isCompoundAnswer(text=''){
  return /wszystkie|odpowiedzi? [a-d](?: i|,)|żadna|powyższ/i.test(text);
}

function teachingExplanationBase(q){
  const correctIndex=Number(q.correct),correct=stripAnswerMeta(answerText(q,correctIndex));
  const domain=learningDomain(q),label=DOMAIN_LABELS[domain]||DOMAIN_LABELS.definition;
  const stem=questionLead(q),all=`${stem} ${correct}`.toLowerCase();
  let why=`Pytanie brzmi: „${stem}”. Poprawna reguła lub informacja to: „${correct}”.`;
  let memory=`${stem} → ${correct}.`;

  if(/odległoś.{0,40}osi obrotu.{0,50}osi haka/.test(all)){
    why='Wysięg to pozioma odległość od osi obrotu żurawia do pionowej osi haka. Nie jest to długość wysięgnika ani wysokość podnoszenia.';
    memory='Oś obrotu → pionowa oś haka = wysięg.';
  } else if(/nazywamy|co to jest|oznacza|to jest:|to:/.test(stem.toLowerCase())){
    why=`Pytanie „${stem}” sprawdza definicję: „${correct}” jest dokładnie tym, co opisano w treści — pozostałe warianty nazywają inne pojęcia, elementy albo czynności.`;
    memory=`Definicja: ${stem} → ${correct}.`;
  } else if(domain==='dozor'){
    if(/badani[ea] okresow/.test(all)&&/pełn/.test(correct.toLowerCase())){why='Badania okresowe są elementem dozoru pełnego. W tej formie dozoru urządzenie jest cyklicznie badane przez właściwą jednostkę dozoru technicznego.';memory='Badania okresowe → dozór pełny.';}
    else if(/badani[ea] odbiorcz/.test(all)){why=`Badanie odbiorcze wykonuje się przed pierwszym dopuszczeniem urządzenia do eksploatacji. Dlatego właściwa odpowiedź to „${correct}”.`;memory='Odbiorcze = przed pierwszą decyzją zezwalającą na eksploatację.';}
    else if(/doraźn/.test(all)){why=`Badanie doraźne wiąże się ze szczególnym zdarzeniem lub zmianą w urządzeniu, a nie ze zwykłym terminem okresowym. W tym pytaniu takim przypadkiem jest: „${correct}”.`;memory=`Doraźne = po zdarzeniu lub istotnej zmianie; tutaj: ${correct}.`;}
    else if(/decyzj.{0,35}wydaje/.test(all)){why=`Decyzję administracyjną zezwalającą na eksploatację wydaje właściwy organ dozoru technicznego, nie operator, konserwator ani serwis. Poprawnie: „${correct}”.`;memory='Konserwator przegląda; organ dozoru wydaje decyzję.';}
    else {why=`To pytanie sprawdza konkretną zasadę dozoru technicznego, a nie budowę maszyny. Obowiązująca odpowiedź egzaminacyjna brzmi: „${correct}”.`;memory=`Dozór: ${stem} → ${correct}.`;}
  } else if(domain==='mounting'){
    if(/kotw.{0,20}tracon/.test(all)){why='Kotwy tracone są osadzane w fundamencie i pozostają w nim po demontażu żurawia. Stosuje się je więc przy stacjonarnym posadowieniu żurawia.';memory='Kotwa tracona zostaje w fundamencie → montaż stacjonarny.';}
    else if(/balast|przeciwwag/.test(all)){why=`Balast lub przeciwwaga równoważy moment wywracający żuraw. W warunku z pytania prawidłowy skutek albo sposób zastosowania to: „${correct}”.`;memory=`Balast/przeciwwaga → stateczność; tutaj: ${correct}.`;}
    else {why=`Pytanie dotyczy konkretnej konfiguracji albo etapu montażu żurawia. Dla opisanego przypadku właściwe jest: „${correct}”.`;memory=`Montaż: ${stem} → ${correct}.`;}
  } else if(domain==='load'){
    why=`Udźwig zależy od konfiguracji żurawia (długość wysięgnika, balast, olinowanie) i wysięgu. Najpierw ustal konfigurację z treści pytania, potem znajdź w diagramie/tabeli wartość dla podanego wysięgu; masę zawiesia lub trawersy odejmij od odczytu. Dla danych z pytania wynik to: „${correct}”.`;
    memory=`Konfiguracja → wysięg → odczyt → minus osprzęt = ${correct}.`;
  } else if(domain==='rigging'){
    why=`Zawiesie i sposób podwieszenia dobiera się do masy ładunku, środka ciężkości, punktów zaczepienia i kąta cięgien, bez przekraczania dopuszczalnego obciążenia roboczego. Dla sytuacji z pytania prawidłowe jest: „${correct}”.`;
    memory=`Ładunek: masa + środek ciężkości + punkty zaczepienia → ${correct}.`;
  } else if(domain==='documents'){
    why=`Pytanie „${stem}” sprawdza dokument lub osobę odpowiedzialną za potwierdzenie. Instrukcja określa zasady, dziennik konserwacji historię usterek, a księga rewizyjna protokoły i decyzje. Właściwie: „${correct}”.`;
    memory=`Dokumentacja: ${stem} → ${correct}.`;
  } else if(domain==='electric'){
    why=`Przy urządzeniach i liniach elektrycznych liczy się zapobieganie dotknięciu oraz przeskokowi łuku. Dla warunku z pytania prawidłowa zasada brzmi: „${correct}”.`;
    memory=`Elektryka: rozpoznaj napięcie i zagrożenie → ${correct}.`;
  } else if(domain==='weather'){
    why=`Warunki atmosferyczne mogą pogorszyć stateczność, widoczność i kontrolę nad ładunkiem. Granice pracy określa instrukcja urządzenia, a tutaj poprawne działanie lub wartość to: „${correct}”.`;
    memory=`Pogoda + instrukcja żurawia → ${correct}.`;
  } else if(domain==='hydraulic'){
    why=`W hydraulice pompa wytwarza przepływ, zawory nim sterują, a siłownik lub silnik hydrauliczny zamienia energię oleju na ruch. W tym pytaniu właściwe jest: „${correct}”.`;
    memory=`Pompa → sterowanie → odbiornik; tutaj: ${correct}.`;
  } else if(domain==='safety'){
    why=`W sytuacji z pytania („${stem}”) najpierw usuwa się zagrożenie i zabezpiecza ludzi oraz maszynę, a dopiero potem działa dalej. Dlatego prawidłowe jest: „${correct}”.`;
    memory=`Najpierw zagrożenie i zabezpieczenie, potem działanie → ${correct}.`;
  } else if(domain==='operation'){
    why=`Obsługa ma wykryć usterkę przed pracą albo zapobiec jej pogłębianiu. Dla elementu i warunku z pytania prawidłowa czynność to: „${correct}”.`;
    memory=`Sprawdź → oceń → zareaguj; tutaj: ${correct}.`;
  } else if(domain==='earthworks'){
    why=`W robotach ziemnych trzeba uwzględnić stateczność gruntu, położenie maszyny i kolejność pracy. W tym przypadku właściwa zasada brzmi: „${correct}”.`;
    memory=`Grunt + ustawienie + kolejność → ${correct}.`;
  } else if(domain==='mechanics'){
    const part=machinePartInfo(correct)||machinePartInfo(stem);
    if(part){why=`${part.name} ${part.fn}. ${part.where}.`;memory=part.memory;}
    else {why=`Pytanie sprawdza funkcję albo budowę elementu maszyny. Właściwe dopasowanie to: „${correct}”.`;memory=`Element → funkcja; tutaj: ${correct}.`;}
  } else if(/co to jest|nazywa|definicj|oznacza|to:/.test(stem.toLowerCase())){
    why=`To pytanie wymaga rozpoznania definicji. „${correct}” jako jedyna odpowiedź podaje znaczenie zgodne z pytanym pojęciem.`;
    memory=`${stem} = ${correct}.`;
  }

  if(isCompoundAnswer(correct)) memory=`Sprawdź każdy wariant osobno. Wynik: ${correct}.`;
  return {domain,label,correct,correctIndex,why,memory};
}

function answerReasonBase(q,index,data){
  const answer=stripAnswerMeta(answerText(q,index));
  if(index===data.correctIndex)return `to właściwa odpowiedź: ${data.why.charAt(0).toLowerCase()}${data.why.slice(1)}`;
  const low=answer.toLowerCase(),correctLow=data.correct.toLowerCase();
  if(/wszystkie/.test(low))return 'odpada, ponieważ nie wszystkie pozostałe warianty są prawdziwe.';
  if(/żadna|wszystkie.*nieprawidł/.test(low))return 'odpada, ponieważ wśród pozostałych wariantów znajduje się odpowiedź prawidłowa.';
  if(/odpowiedzi? [a-d](?: i|,)/.test(low))return 'odpada, ponieważ wskazany zestaw zawiera co najmniej jeden wariant nieprawidłowy albo pomija prawidłowy.';
  if(/nie|nigdy|zabron|nie wolno/.test(low)!==/nie|nigdy|zabron|nie wolno/.test(correctLow))return 'odwraca warunek, zakaz lub obowiązek podany w prawidłowej zasadzie.';
  if(/\d/.test(answer)&&/\d/.test(data.correct))return `podaje inną wartość niż wymagana. Dla tego warunku właściwa wartość to „${data.correct}”.`;
  const part=machinePartInfo(answer);
  if(part)return `${part.name} ${part.fn}, ale pytanie wymaga innej funkcji lub elementu.`;
  const domainHints={
    dozor:'myli formę dozoru, rodzaj badania, właściwy organ albo wymagany termin.',
    documents:'wskazuje niewłaściwy dokument, osobę albo sposób potwierdzenia.',
    mounting:'dotyczy innej konfiguracji, rodzaju posadowienia albo etapu montażu.',
    load:'nie odpowiada zależności między konfiguracją, wysięgiem, obciążeniem i statecznością.',
    rigging:'nie spełnia warunku bezpiecznego podwieszenia lub prowadzenia ładunku.',
    electric:'nie usuwa zagrożenia elektrycznego albo stosuje niewłaściwy warunek bezpieczeństwa.',
    weather:'nie uwzględnia granic pracy określonych dla warunków atmosferycznych.',
    hydraulic:'myli źródło przepływu, element sterujący albo odbiornik hydrauliczny.',
    safety:'pomija zagrożenie, zabezpieczenie albo właściwą kolejność działania.',
    operation:'pomija warunki kontroli lub prowadzi do niewłaściwej reakcji na usterkę.',
    earthworks:'pomija stateczność gruntu, ustawienie maszyny albo prawidłową kolejność robót.',
    mechanics:'przypisuje elementowi inną funkcję niż wymagana w pytaniu.',
    definition:'nie odpowiada definicji lub relacji wskazanej w pytaniu.'
  };
  return domainHints[data.domain]||domainHints.definition;
}

window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=teachingExplanation(q),st=learningStatusFor(q);
  const alternatives=(q.a||[]).map((text,i)=>`<li class="${i===d.correctIndex?'goodText':''}"><b>${letter(i)}. ${escapeHtml(clean(text))}</b><br><span>${i===d.correctIndex?'✅':'❌'} ${escapeHtml(answerReason(q,i,d))}</span></li>`).join('');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>Wyjaśnienie</b><span class="small">${d.label[0]} ${escapeHtml(d.label[1])}</span></div></div>
    <div class="assistant-correct"><span>✅ Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>💡 Dlaczego?</b><p>${escapeHtml(d.why)}</p></div>
    <div class="assistant-section memory-tip"><b>🧠 Zapamiętaj</b><p>${escapeHtml(d.memory)}</p></div>
    ${expanded?`<div class="assistant-section"><b>🔎 Odpowiedzi po kolei</b><ul class="answer-reasons">${alternatives}</ul></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'🔎 Dlaczego inne są złe?'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};

// MUSI pozostać ostatnią definicją explanationHTML w pliku. Wcześniejsze
// implementacje zachowano dla zgodności, ale ta jest jedyną aktywną wersją.
window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=teachingExplanation(q),st=learningStatusFor(q);
  const alternatives=(q.a||[]).map((answer,i)=>`<li class="${i===d.correctIndex?'goodText':''}"><b>${letter(i)}. ${escapeHtml(clean(answer))}</b><br><span>${i===d.correctIndex?'✅':'❌'} ${escapeHtml(answerReason(q,i,d))}</span></li>`).join('');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>Wyjaśnienie</b><span class="small">${d.label[0]} ${escapeHtml(d.label[1])}</span></div></div>
    <div class="assistant-correct"><span>✅ Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>💡 Dlaczego?</b><p>${escapeHtml(d.why)}</p></div>
    <div class="assistant-section memory-tip"><b>🧠 Zapamiętaj</b><p>${escapeHtml(d.memory)}</p></div>
    ${expanded?`<div class="assistant-section"><b>🔎 Odpowiedzi po kolei</b><ul class="answer-reasons">${alternatives}</ul></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'🔎 Dlaczego inne są złe?'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};

setTimeout(ensureUnifiedMentorUI,0);

// === 6.1.1: aktywny Mentor, historia gotowości i trening jednym kliknięciem ===
function mentorHistoryKey(machineId=activeMachine){return `udt_mentor_readiness_history_v2_${machineId}`} 
function mentorDayKey(date=new Date()){return calendarDayKey(date)}
function mentorReadinessHistory(current){
  let history=[];try{history=JSON.parse(localStorage.getItem(mentorHistoryKey())||'[]')}catch{}
  if(!Array.isArray(history))history=[];
  const day=mentorDayKey();const last=history[history.length-1];
  if(last?.day===day){last.value=current}else history.push({day,value:current});
  history=history.slice(-90);localStorage.setItem(mentorHistoryKey(),JSON.stringify(history));
  const previous=[...history].reverse().find(x=>x.day!==day);
  return {history,previous:previous?.value??null,delta:previous==null?null:current-previous.value};
}
function mentorReadinessTone(value){return value>=85?{emoji:'🟢',label:'Bardzo dobra gotowość',cls:'ready-good'}:value>=60?{emoji:'🟡',label:'Gotowość średnia',cls:'ready-mid'}:{emoji:'🔴',label:'Gotowość wymaga pracy',cls:'ready-low'}}
function mentorQuestionsForCategory(machineId,category){
  const m=MACHINE_META[machineId];if(!m)return [];
  const st=mentorStoredState(machineId);
  return m.questions.filter(q=>mentorCategory(q.q)===category).sort((a,b)=>{
    const sa=st.stats?.[a.id]||{},sb=st.stats?.[b.id]||{};
    const wa=(Number(sa.wrong)||0)*5-(Number(sa.correct)||0)+(sa.attempts?0:2);
    const wb=(Number(sb.wrong)||0)*5-(Number(sb.correct)||0)+(sb.attempts?0:2);
    return wb-wa;
  });
}
function mentorCategoryRecentKey(machineId,category){return `udt_mentor_recent_category_v1_${machineId}_${encodeURIComponent(category)}`}
function mentorLoadRecentCategoryIds(machineId,category){
  try{const x=JSON.parse(localStorage.getItem(mentorCategoryRecentKey(machineId,category))||'[]');return Array.isArray(x)?x.map(String).slice(-40):[]}catch{return []}
}
function mentorSaveRecentCategoryIds(machineId,category,questions){
  const prev=mentorLoadRecentCategoryIds(machineId,category),ids=questions.map(q=>String(q.id));
  localStorage.setItem(mentorCategoryRecentKey(machineId,category),JSON.stringify([...prev,...ids].slice(-40)));
}
function mentorMixedCategoryPool(machineId,category,count=8){
  const ranked=mentorQuestionsForCategory(machineId,category),target=Math.min(Math.max(1,Number(count)||8),ranked.length);
  if(!target)return [];
  const recent=new Set(mentorLoadRecentCategoryIds(machineId,category));
  const priorityCount=Math.min(target,Math.max(1,Math.ceil(target*.75)));
  const priorityWindow=ranked.slice(0,Math.min(ranked.length,Math.max(priorityCount*2,12)));
  const explorationWindow=ranked.slice(Math.min(ranked.length,priorityWindow.length));
  const pick=(source,n,avoidRecent=true)=>{
    const preferred=source.filter(q=>!avoidRecent||!recent.has(String(q.id))),fallback=source.filter(q=>!preferred.includes(q));
    return shuffle([...preferred]).concat(shuffle([...fallback])).slice(0,n);
  };
  const chosen=pick(priorityWindow,priorityCount,true);
  const used=new Set(chosen.map(q=>String(q.id)));
  const exploreSource=explorationWindow.filter(q=>!used.has(String(q.id)));
  chosen.push(...pick(exploreSource,target-chosen.length,true));
  if(chosen.length<target){
    const rest=ranked.filter(q=>!new Set(chosen.map(x=>String(x.id))).has(String(q.id)));
    chosen.push(...pick(rest,target-chosen.length,false));
  }
  const result=shuffle(chosen.slice(0,target));
  mentorSaveRecentCategoryIds(machineId,category,result);
  return result;
}
window.mentorStartTheory=function(category,count=8){
  const target=Math.max(1,Number(count)||8),list=mentorMixedCategoryPool(activeMachine,category,target);
  backToMenu();document.getElementById('mode').value='learn';
  if(!list.length){document.getElementById('source').value='weaknesses';document.getElementById('count').value=Math.min(target,QUESTIONS.length);startNew();return}
  document.getElementById('count').value=list.length;startNew(list);
}
function mentorPrimaryAction(theory,academy){
  const weak=weakestCats761(theory.cats).sort((a,b)=>a.pct-b.pct||b.wrong-a.wrong)[0];
  if(weak)return {label:`Kontynuuj: ${weak.name}`,run:()=>mentorStartTheory(weak.name)};
  if(academy.oralAttempts===0||academy.oralWrong>0)return {label:'Kontynuuj: zadanie obsługowe',run:()=>mentorStartOral()};
  if(academy.techKnown===0||academy.techRepeat>0)return {label:'Kontynuuj: technologia',run:()=>mentorStartTechnology()};
  return {label:'Kontynuuj: trening mieszany',run:()=>mentorStartGames()};
}
function mentorHardReviewPool(limit=8){
  const attempted=QUESTIONS.filter(q=>(state.stats[q.id]?.attempts||0)>0);
  const ranked=attempted.sort((a,b)=>smartWeight(b)-smartWeight(a));
  const fallback=smartSrsPool(limit);
  const merged=[...ranked,...fallback,...QUESTIONS];
  const seen=new Set();
  return merged.filter(q=>!seen.has(q.id)&&seen.add(q.id)).slice(0,limit);
}
function mentorStartHardReview(){
  const target=8,list=mentorHardReviewPool(target);
  backToMenu();document.getElementById('mode').value='learn';
  document.getElementById('count').value=Math.min(target,Math.max(1,list.length));
  if(list.length)startNew(list);else showSessionSetup();
}
function isHomePlanComplete(){
  const x=homePlanState();return !!(x.theory&&x.oral&&x.tech&&(Number(x.games)||0)>=5);
}
window.mentorContinueLearning=function(){
  const theory=mentorTheorySummary(),academy=mentorAcademySummary(),items=homePlanItems(theory,academy);
  const next=items.find(item=>!item.done);
  if(!next){mentorStartHardReview();return}
  if(next.id==='theory')mentorStartHomeTheory();
  else if(next.id==='oral')mentorStartOral();
  else if(next.id==='tech')mentorStartTechnology();
  else mentorStartGames();
}
function mentorPlanDetailed(theory,academy){
  const plan=[];const weakest=weakestCats761(theory.cats).slice(0,2);
  weakest.forEach((x,i)=>plan.push({icon:'📖',title:`${i===0?'Najpierw: ':''}${x.name}`,detail:`${i===0?8:5} pytań • skuteczność ${x.pct}% • ${x.wrong} ${errorsWord761(x.wrong)}`,action:`mentorStartTheory('${x.name.replace(/'/g,"\\'")}',${i===0?8:5})`,label:`${i===0?8:5} pytań`}));
  plan.push({icon:'🎙️',title:'Część obsługowa',detail:'1 zadanie ustne z oceną brakujących elementów',action:'mentorStartOral()',label:'1 zadanie'});
  plan.push({icon:'🚜',title:'Technologia',detail:'1 pełna procedura technologiczna',action:'mentorStartTechnology()',label:'1 zadanie'});
  if(academy.gamesPlayed<10||academy.gamesPct<80)plan.push({icon:'🎮',title:'Utrwalenie kolejności',detail:'5 krótkich rund proceduralnych',action:'mentorStartGames()',label:'5 rund'});
  return plan.slice(0,5);
}
const _ensureUnifiedMentorUI611=window.ensureUnifiedMentorUI||ensureUnifiedMentorUI;
window.ensureUnifiedMentorUI=function(){
  _ensureUnifiedMentorUI611();
  const recommend=document.getElementById('recommendBox');
  if(recommend&&!document.getElementById('mentorDashboardCard'))recommend.insertAdjacentHTML('beforebegin','<div id="mentorDashboardCard" class="mentor-dashboard-card"><div><span>🧠 MENTOR</span><b id="mentorDashReady">0%</b><small id="mentorDashDelta">Gotowość do egzaminu</small></div><button class="mentor-continue" onclick="mentorContinueLearning()">▶ Kontynuuj naukę</button></div>');
  updateMentorDashboard();
}
function updateMentorDashboard(){
  const el=document.getElementById('mentorDashboardCard');if(!el)return;
  const theory=mentorTheorySummary(),academy=mentorAcademySummary(),ready=mentorReadiness(theory,academy),hist=mentorReadinessHistory(ready),tone=mentorReadinessTone(ready);
  el.classList.remove('ready-good','ready-mid','ready-low');el.classList.add(tone.cls);
  document.getElementById('mentorDashReady').textContent=`${tone.emoji} ${ready}%`;
  document.getElementById('mentorDashDelta').textContent=hist.delta===null?'Pierwszy zapis gotowości':`${hist.delta>=0?'↑':'↓'} ${Math.abs(hist.delta)} pkt od poprzedniego dnia`;
}
const _updateDashboard611=window.updateDashboard;
window.updateDashboard=function(){_updateDashboard611();updateMentorDashboard()}
window.showUnifiedMentor=function(){
  ensureUnifiedMentorUI();hideMainPanels();document.getElementById('mentorPanel').classList.remove('hidden');
  const theory=mentorTheorySummary(),academy=mentorAcademySummary(),ready=mentorReadiness(theory,academy),hist=mentorReadinessHistory(ready),tone=mentorReadinessTone(ready),plan=mentorPlanDetailed(theory,academy),weak=weakestCats761(theory.cats).slice(0,6);
  const deltaText=hist.delta===null?'To pierwszy zapis — jutro zobaczysz porównanie.':`${hist.delta>=0?'⬆':'⬇'} ${Math.abs(hist.delta)} punktów względem poprzedniego dnia (${hist.previous}% → ${ready}%).`;
  document.getElementById('mentorBody').innerHTML=`
  <div class="mentor-readiness mentor-readiness-big ${tone.cls}"><div><span>GOTOWOŚĆ DO EGZAMINU</span><b>${tone.emoji} ${ready}%</b><h3>${tone.label}</h3><p>${deltaText}</p><button class="mentor-continue" onclick="mentorContinueLearning()">▶ Kontynuuj naukę</button></div><div class="readiness-ring" style="--p:${ready}">${ready}%</div></div>
  ${examDateCardHTML()}
  <div class="mentor-card mentor-today"><h2>📋 Dzisiaj zrób</h2>${plan.map((x,i)=>`<button class="mentor-plan-row" onclick="${x.action}"><span>${x.icon}</span><div><b>${i+1}. ${escapeHtml(x.title)}</b><small>${escapeHtml(x.detail)}</small></div><strong>${escapeHtml(x.label)} ›</strong></button>`).join('')}</div>
  <div class="mentor-overview"><div><b>${theory.pct}%</b><span>teoria ABC</span></div><div><b>${theory.totalSeen}/${theory.totalQuestions}</b><span>pytań poznanych</span></div><div><b>${academy.oralKnown}</b><span>obsługa: umiem</span></div><div><b>${academy.techKnown}</b><span>technologia: umiem</span></div><div><b>${academy.gamesPct}%</b><span>gry</span></div><div><b>${academy.examPct}%</b><span>egzaminy 1:1</span></div></div>
  <div class="mentor-card"><h2>🎯 Kliknij słaby dział i ćwicz</h2>${weak.length?weak.map(x=>`<button class="mentor-skill mentor-skill-button" onclick="mentorStartTheory('${x.name.replace(/'/g,"\\'")}')"><div><b>${escapeHtml(x.name)}</b><span>${x.total||x.questions} pytań w dziale • ${x.wrong} ${errorsWord761(x.wrong)}</span></div><strong>${x.pct}% ›</strong><div class="mini-progress"><div style="width:${x.pct}%"></div></div></button>`).join(''):'<p class="small">Za mało odpowiedzi do analizy działów.</p>'}</div>
  <div class="mentor-card"><h2>Historia gotowości</h2>${hist.history.slice(-7).map(x=>`<div class="history-item"><span>${new Date(x.day+'T12:00:00').toLocaleDateString('pl-PL',{weekday:'short',day:'2-digit',month:'2-digit'})}</span><b>${x.value}%</b></div>`).join('')}</div>`;
  window.scrollTo({top:0,behavior:'smooth'});
}
function mentorDistractorReason(q,index,data){
  const text=answerText(q,index).toLowerCase(),question=clean(q.q).toLowerCase();
  if(index===data.correctIndex)return 'realizuje właściwą zasadę i zachowuje bezpieczną kolejność działania.';
  if(/pożar|zapali|pali się/.test(question)){
    if(/ucie|oddal|opuści/.test(text))return 'pomija bezpieczne zatrzymanie maszyny; pozostawiony napęd lub podniesiony osprzęt mogą zwiększyć zagrożenie.';
    if(/gasi|gaśnic/.test(text)&&!/zatrzym|poło|opuś/.test(text))return 'zaczyna gaszenie przed unieruchomieniem i zabezpieczeniem maszyny.';
    if(/jecha|przemiesz|kontynu/.test(text))return 'przemieszczanie płonącej maszyny może rozwinąć pożar i zagrozić kolejnym osobom.';
  }
  if(/pierwsz.*pomoc|poszkod|resuscyt|aed|krwaw|oparze/.test(question))return 'nie zachowuje priorytetu ratowania życia albo może pogorszyć stan poszkodowanego.';
  if(/hydraul|olej|smar|filtr|chłodz|paliw|ciśn/.test(question))return 'pomija właściwe warunki kontroli, wymagany parametr albo bezpieczną reakcję na nieprawidłowość.';
  if(/statecz|podpor|grunt|wykop|skar[pb]|klin.*odłam/.test(question))return 'nie zapewnia wymaganej stateczności lub ignoruje wpływ podłoża, krawędzi i położenia maszyny.';
  if(/linia.*elektro|napięci|poraż|przewod.*kv/.test(question))return 'nie odpowiada wymaganej strefie bezpieczeństwa dla podanego napięcia.';
  return 'jest częściowo prawdziwa albo brzmi rozsądnie, ale nie spełnia wszystkich warunków zapisanych w pytaniu.';
}
window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=richerExplanationData(q,selectedIndex),st=learningStatusFor(q),r=explanationRule(q,d.correct);
  const alternatives=d.distractors.map(x=>`<li class="${x.correct?'goodText':''}"><b>${letter(x.i)}.</b> ${escapeHtml(x.text)} — ${escapeHtml(mentorDistractorReason(q,x.i,d))}</li>`).join('');
  const trap=r.principle.includes('kolejność')?'Nie pomijaj pierwszego kroku bezpieczeństwa tylko dlatego, że dalsza czynność brzmi bardziej „aktywnie”.':(d.mistake||'Uważaj na odpowiedzi częściowo prawdziwe — komisja ocenia pełny warunek, nie ogólny sens.');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>O co tu chodzi?</b><span class="small">Zasada, przykład i pułapka — bez zapamiętywania litery</span></div></div>
    <div class="assistant-correct"><span>📖 Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>🙂 Po ludzku</b><p>${escapeHtml(r.human)}</p></div>
    <div class="assistant-section"><b>🧠 Zasada</b><p>${escapeHtml(r.principle)}</p></div>
    <div class="assistant-section assistant-more"><b>🚜 Przykład z praktyki</b><p>${escapeHtml(r.practice)}</p></div>
    <div class="assistant-section common-mistake"><b>⚠️ Pułapka egzaminatora</b><p>${escapeHtml(trap)}</p></div>
    ${expanded?`<div class="assistant-section assistant-technical"><b>⚙️ Technicznie</b><p>${escapeHtml(d.technical)}</p></div><div class="assistant-section"><b>❌ Dlaczego pozostałe odpadają?</b><ul class="answer-reasons">${alternatives}</ul></div><div class="assistant-section memory-tip"><b>📋 Co zapamiętać</b><p>${escapeHtml(d.tip||r.principle)}</p></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'📖 Dlaczego inne są złe?'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};
setTimeout(()=>{ensureUnifiedMentorUI();updateMentorDashboard()},0);




// === 6.4.0: termin egzaminu i planowanie Mentora ===
function examDateKey(machineId=activeMachine){return `udt_exam_date_v1_${machineId}`}
function getExamDate(machineId=activeMachine){return localStorage.getItem(examDateKey(machineId))||''}
function setExamDate(value,machineId=activeMachine){
  const v=String(value||'').trim();
  if(v)localStorage.setItem(examDateKey(machineId),v);else localStorage.removeItem(examDateKey(machineId));
  if(machineId===activeMachine){renderHomeDashboard();updateMentorDashboard()}
}
function examDateInfo(machineId=activeMachine){
  const raw=getExamDate(machineId);if(!raw)return {raw:'',days:null,label:'Brak terminu',phase:'none'};
  const exam=new Date(raw+'T12:00:00'),today=new Date(homeDayKey()+'T12:00:00');
  const days=Math.ceil((exam-today)/86400000);
  const label=days>1?`Za ${days} dni`:days===1?'Jutro':days===0?'Dzisiaj':`Minął ${Math.abs(days)} ${Math.abs(days)===1?'dzień':'dni'} temu`;
  const phase=days<0?'past':days<=1?'final':days<=3?'exam':days<=7?'focus':days<=14?'consolidate':'build';
  return {raw,days,label,phase,dateLabel:exam.toLocaleDateString('pl-PL',{day:'2-digit',month:'long',year:'numeric'})};
}
function examPhaseText(info=examDateInfo()){
  if(!info.raw)return 'Ustaw termin, a Mentor dopasuje tempo nauki.';
  if(info.phase==='past')return 'Termin minął — zaktualizuj datę lub oznacz kolejny egzamin.';
  if(info.phase==='final')return 'Lekka powtórka, procedury i spokój. Bez maratonu nowych pytań.';
  if(info.phase==='exam')return 'Tryb egzaminacyjny: słabości, symulator i procedury.';
  if(info.phase==='focus')return 'Priorytet: SRS, najsłabszy dział i pełny Plan dnia.';
  if(info.phase==='consolidate')return 'Utrwalaj materiał i systematycznie zmniejszaj liczbę słabości.';
  return 'Buduj pokrycie bazy bez przeciążania się.';
}
function examDailyTarget(info=examDateInfo()){
  if(!info.raw||info.days===null||info.days<0)return Math.max(8,Math.min(30,Number(state.dailyGoal)||25));
  const due=srsDueQuestions().length,unseen=QUESTIONS.filter(q=>(state.stats[q.id]?.attempts||0)===0).length;
  const base=info.days<=1?12:info.days<=3?24:info.days<=7?40:info.days<=14?30:Math.max(15,Math.ceil(unseen/Math.max(1,info.days)));
  return Math.max(8,Math.min(80,Math.max(base,Math.min(due,base+20))));
}
function examDateCardHTML(compact=false){
  const info=examDateInfo(),target=examDailyTarget(info);
  return `<div class="exam-date-card ${compact?'compact':''}"><div><span>📅 TERMIN EGZAMINU</span><b>${info.raw?escapeHtml(info.dateLabel):'Nie ustawiono'}</b><small>${info.raw?escapeHtml(info.label):'Dodaj datę dla tego modułu'}</small></div><div class="exam-date-actions"><strong>${info.raw?`${target} pytań/dzień`:'—'}</strong><button class="secondary mini-btn" onclick="showSettings()">${info.raw?'Zmień':'Ustaw datę'}</button></div><p>${escapeHtml(examPhaseText(info))}</p></div>`;
}
function saveExamDateSetting(){
  const input=document.getElementById('examDateInput');if(!input)return;
  if(!input.value){if(typeof toastA==='function')toastA('Wybierz datę egzaminu, potem zapisz termin.');input.focus();return}
  setExamDate(input.value,activeMachine);if(typeof toastA==='function')toastA('Termin egzaminu zapisany');
  showSettings();
}
function clearExamDateSetting(){const input=document.getElementById('examDateInput');if(input)input.value='';setExamDate('',activeMachine);showSettings()}


// === 6.2.0: ekran Start jako centrum dowodzenia ===
function homePlanKey(machineId=activeMachine){return `udt_home_plan_v621_${machineId}`} 
function homeDayKey(){return calendarDayKey()}
function newHomePlan(day=homeDayKey()){return {day,theory:false,oral:false,tech:false,games:0,theoryCategory:null}}
function homePlanState(machineId=activeMachine){
  let x={};try{x=JSON.parse(localStorage.getItem(homePlanKey(machineId))||'{}')}catch{}
  const day=homeDayKey();if(x.day!==day)x=newHomePlan(day);return x;
}
function chooseHomeTheoryCategory(theory){
  const weak=weakestCats761(theory.cats).sort((a,b)=>a.pct-b.pct||b.wrong-a.wrong)[0];
  return weak?.name||null;
}
function ensureHomePlan(theory,machineId=activeMachine){
  const x=homePlanState(machineId);
  if(!Object.prototype.hasOwnProperty.call(x,'theoryCategory')||x.theoryCategory===undefined){x.theoryCategory=null}
  if(!x.theory&&x.theoryCategory===null){
    x.theoryCategory=chooseHomeTheoryCategory(theory);
    localStorage.setItem(homePlanKey(machineId),JSON.stringify(x));
  }else if(!x.theory&&x.theoryCategory){
    // 7.6.1: plan dnia nie trzyma się działu, który przestał być najsłabszy
    // (np. 100% skuteczności, brak błędów albo mała pula). Po błędnej
    // odpowiedzi Mentor od razu wskazuje aktualny najsłabszy dział.
    const chosen=chooseHomeTheoryCategory(theory);
    if(chosen!==x.theoryCategory){
      x.theoryCategory=chosen;
      localStorage.setItem(homePlanKey(machineId),JSON.stringify(x));
    }
  }
  return x;
}
function saveHomePlan(x,machineId=activeMachine){localStorage.setItem(homePlanKey(machineId),JSON.stringify(x));if(machineId===activeMachine)renderHomeDashboard()}
function markHomePlan(kind,amount=1,machineId=activeMachine){const x=homePlanState(machineId);if(kind==='games')x.games=Math.max(0,(x.games||0)+amount);else x[kind]=true;saveHomePlan(x,machineId)}
function homePlanItems(theory,academy){
  const plan=ensureHomePlan(theory);
  return [
    {id:'theory',icon:'📖',title:plan.theoryCategory?`8 pytań: ${plan.theoryCategory}`:'8 pytań ABC',done:!!plan.theory,run:'mentorStartHomeTheory()'},
    {id:'oral',icon:'🎙️',title:'1 zadanie obsługowe',done:!!plan.oral,run:'mentorStartOral()'},
    {id:'tech',icon:'🚜',title:'1 zadanie technologiczne',done:!!plan.tech,run:'mentorStartTechnology()'},
    {id:'games',icon:'🎮',title:'5 rund proceduralnych',done:(Number(plan.games)||0)>=5,run:'mentorStartGames()'}
  ];
}
function bestStudyStreak(){
  const days=[...new Set(state.studyDays||[])].sort();let best=0,current=0,last=null;
  days.forEach(k=>{const d=new Date(k+'T12:00:00');if(last&&Math.round((d-last)/86400000)===1)current++;else current=1;best=Math.max(best,current);last=d});return best;
}
function latestUnlockedAchievement(){
  const all=[];
  try{ACHIEVEMENTS.forEach(a=>{if(a.ok())all.push({e:a.e,n:a.n,d:a.d})})}catch{}
  try{ACADEMY_BADGES.forEach(a=>{if(a[3]())all.push({e:a[1],n:a[2],d:'Osiągnięcie Akademii Operatora'})})}catch{}
  return all[all.length-1]||null;
}
function showSessionSetup(){
  hideMainPanels();document.getElementById('setup').classList.remove('hidden');updateBottomNav761();scrollTop761();
  const modeEl=document.getElementById('mode'),countEl=document.getElementById('count');
  const syncExamCount=()=>{
    if(modeEl.value==='exam'){countEl.value=EXAM_SIM_PARAMS.questions;countEl.disabled=true}
    else countEl.disabled=false;
  };
  modeEl.onchange=syncExamCount;syncExamCount();
}
function renderHomeDashboard(){
  const dash=document.getElementById('dashboard');if(!dash||dash.classList.contains('hidden'))return;
  const theory=mentorTheorySummary(),academy=mentorAcademySummary(),ready=mentorReadiness(theory,academy),hist=mentorReadinessHistory(ready),tone=mentorReadinessTone(ready),items=homePlanItems(theory,academy);
  const done=items.filter(x=>x.done).length;
  const readiness=document.getElementById('homeReadiness');readiness?.classList.remove('ready-good','ready-mid','ready-low');readiness?.classList.add(tone.cls);
  const val=document.getElementById('homeReadyValue');if(val)val.textContent=`${tone.emoji} ${ready}%`;
  const ring=document.getElementById('homeReadyRing');if(ring){ring.style.setProperty('--p',ready);ring.textContent=`${ready}%`}
  const weakest=weakestCats761(theory.cats).sort((a,b)=>a.pct-b.pct||b.wrong-a.wrong)[0];
  const text=document.getElementById('homeReadyText');if(text)text.textContent=weakest?`Najbardziej obniża wynik: ${weakest.name} (${weakest.pct}%). Kliknij, aby zobaczyć rozbicie.`:'Rozwiąż kilka pytań, aby Mentor mógł rzetelnie rozbić wynik.';
  const list=document.getElementById('homePlanList');if(list)list.innerHTML=items.map(x=>`<button class="home-plan-item ${x.done?'done':''}" onclick="${x.run}"><span>${x.done?'✅':x.icon}</span><b>${escapeHtml(x.title)}</b><small>${x.done?'ukończone':'rozpocznij ›'}</small></button>`).join('');
  const label=document.getElementById('homePlanLabel');if(label)label.textContent=`${done}/${items.length} ukończone`;
  const bar=document.getElementById('homePlanBar');if(bar)bar.style.width=`${Math.round(done/items.length*100)}%`;
  const cont=document.getElementById('homeContinueBtn');if(cont)cont.textContent=done===0?'▶ Rozpocznij plan dnia':done===items.length?'🎉 Powtórz trudne pytania':done===items.length-1?'🏁 Dokończ plan dnia':'▶ Kontynuuj trening';
  let examCard=document.getElementById('homeExamDateCard');if(!examCard&&cont){cont.insertAdjacentHTML('afterend','<div id="homeExamDateCard"></div>');examCard=document.getElementById('homeExamDateCard')}if(examCard)examCard.innerHTML=examDateCardHTML(true);
  document.getElementById('homeStreak').textContent=`${studyStreak()} ${daysWord761(studyStreak())}`;
  document.getElementById('homeBestStreak').textContent=`Rekord: ${bestStudyStreak()} ${daysWord761(bestStudyStreak())}`;
  const delta=hist.delta;document.getElementById('homeProgressDelta').textContent=delta==null?'—':`${delta>=0?'⬆':'⬇'} ${Math.abs(delta)} pkt`;
  document.getElementById('homeProgressText').textContent=delta==null?'Pierwszy pomiar gotowości':`${hist.previous}% → ${ready}% względem poprzedniego dnia`;
  const ach=latestUnlockedAchievement();document.getElementById('homeAchievement').textContent=ach?`${ach.e} ${ach.n}`:'Jeszcze czeka';document.getElementById('homeAchievementText').textContent=ach?ach.d:'Pierwsze odblokujesz już po jednej odpowiedzi.';
  document.getElementById('homeMentorTitle').textContent=weakest?`Dzisiaj: ${weakest.name}`:'Zbuduj pierwsze dane';
  document.getElementById('homeMentorText').textContent=weakest?`Masz tu ${weakest.pct}% skuteczności i ${weakest.wrong} ${errorsWord761(weakest.wrong)}. Zacznij plan od teorii, potem zrób obsługę i technologię.`:'Zrób krótką sesję ABC. Potem Mentor przestanie zgadywać i poda konkretny priorytet.';
}
const _backToMenu620=window.backToMenu;
window.backToMenu=function(){_backToMenu620();document.getElementById('setup')?.classList.add('hidden');document.getElementById('dashboard')?.classList.remove('hidden');renderHomeDashboard()};
const _updateDashboard620=window.updateDashboard;
window.updateDashboard=function(){_updateDashboard620();renderHomeDashboard()};
// Zaliczenie teorii Planu dnia odbywa się bezpośrednio w app.js w funkcji finish().
// Nie opakowujemy już finish() wrapperem, bo wewnętrzne wywołania mogły omijać wrapper.

const _rateOral620=window.rateOral;
window.rateOral=function(grade){_rateOral620(grade);markHomePlan('oral')};
const _recordGame620=window.recordGame;
window.recordGame=function(ok,xp){_recordGame620(ok,xp);markHomePlan('games',1)};
setTimeout(()=>{document.getElementById('setup')?.classList.add('hidden');renderHomeDashboard()},0);

// === 6.3.0: wyjaśnienia zależne od typu pytania ===
const EXPLANATION_ENGINE_VERSION='6.3.0';

function detectQuestionType(q){
  const question=clean(q?.q||'').toLowerCase();
  const answers=(q?.a||[]).map(a=>clean(typeof a==='string'?a:(a?.text||a?.answer||''))).join(' ').toLowerCase();
  const all=`${question} ${answers}`;
  if(/bhp|bezpiecz|zagroż|nie wolno|zabron|poraż|pożar|wypad|poszkod|pierwsz.*pomoc|strefa niebezpieczna|klin odłamu|przewróc|stateczno/.test(all))return 'safety';
  if(/kolejno|technolog|wykop|nasyp|plantow|profilow|załad|urobek|skar[pb]|zagęszcz|odspaj|zasyp|równan|wykonanie robót/.test(all))return 'technology';
  if(/obsług|eksploat|kontrol|sprawd|uzupeł|wymian|smarow|poziom oleju|filtr|przegląd|uruchom|wyłącz|temperatur|ciśnienie/.test(all))return 'operation';
  if(/jak działa|zasad.*dział|powoduje|w wyniku|dlaczego|mechanizm|przekazuje|zmniejsza|zwiększa|wytwarza|kieruje przepływ/.test(all))return 'principle';
  if(/który.*element|co to jest|służy do|odpowiada za|znajduje się|nazywa się|jest częścią|zwolnic|rozdzielacz|hamulce|pompa|siłownik|przekładnia|akumulator|alternator|rozrusznik|sworzeń|tuleja/.test(all))return 'machine_part';
  return 'principle';
}

const MACHINE_PART_KNOWLEDGE=[
  [/zwolnic.{0,20}planetar/i,{name:'zwolnice planetarne',fn:'redukują prędkość obrotową i zwiększają moment obrotowy przekazywany na koła lub gąsienice',where:'są umieszczone w końcowej części układu napędowego, przy kołach lub kołach napędowych gąsienic',failure:'ich zużycie może powodować hałas, luzy, przegrzewanie i utratę siły napędowej',memory:'Zwolnica = wolniej na wyjściu, ale z większym momentem.'}],
  [/rozdzielacz.{0,20}hydraul/i,{name:'rozdzielacz hydrauliczny',fn:'kieruje strumień oleju hydraulicznego do wybranego odbiornika, np. siłownika lub silnika hydraulicznego',where:'znajduje się w układzie hydraulicznym pomiędzy pompą a odbiornikami',failure:'usterka powoduje brak, opóźnienie lub niekontrolowany ruch funkcji roboczej',memory:'Rozdzielacz rozdziela olej — nie przenosi napędu mechanicznego na koła.'}],
  [/hamulc.{0,15}mokr/i,{name:'hamulce mokre',fn:'wyhamowują maszynę, a ich tarcze pracują w kąpieli olejowej, co poprawia chłodzenie i trwałość',where:'są zabudowane w moście lub piaście układu jezdnego',failure:'zużycie może wydłużyć drogę hamowania lub osłabić skuteczność hamulca',memory:'Hamulce mokre = hamowanie; olej je chłodzi i smaruje.'}],
  [/pompa.{0,20}hydraul/i,{name:'pompa hydrauliczna',fn:'wytwarza przepływ oleju; ciśnienie pojawia się, gdy przepływ napotyka opór',where:'jest napędzana przez silnik i zasila układ hydrauliczny',failure:'uszkodzenie powoduje spadek wydajności, hałas, przegrzewanie lub brak ruchów roboczych',memory:'Pompa daje przepływ, obciążenie tworzy ciśnienie.'}],
  [/siłownik.{0,20}hydraul/i,{name:'siłownik hydrauliczny',fn:'zamienia energię ciśnienia oleju na ruch liniowy i siłę',where:'łączy układ hydrauliczny z elementem roboczym maszyny',failure:'nieszczelność powoduje opadanie osprzętu, słabą siłę lub nierówny ruch',memory:'Siłownik = ruch prostoliniowy.'}],
  [/silnik.{0,20}hydraul/i,{name:'silnik hydrauliczny',fn:'zamienia energię hydrauliczną na ruch obrotowy',where:'napędza elementy wymagające obrotu, np. jazdę, obrót nadwozia lub osprzęt',failure:'usterka objawia się spadkiem momentu, nierówną pracą lub brakiem obrotu',memory:'Silnik hydrauliczny = obrót.'}],
  [/akumulator/i,{name:'akumulator',fn:'magazynuje energię elektryczną i zasila rozrusznik oraz odbiorniki przy wyłączonym silniku',where:'jest częścią instalacji elektrycznej maszyny',failure:'słaby akumulator utrudnia rozruch i powoduje spadki napięcia',memory:'Akumulator magazynuje energię; alternator ją uzupełnia.'}],
  [/alternator/i,{name:'alternator',fn:'wytwarza energię elektryczną podczas pracy silnika i ładuje akumulator',where:'jest napędzany mechanicznie przez silnik',failure:'awaria powoduje rozładowywanie akumulatora i zapalenie kontrolki ładowania',memory:'Alternator ładuje podczas pracy silnika.'}],
  [/rozrusznik/i,{name:'rozrusznik',fn:'obraca wałem silnika podczas uruchamiania',where:'jest połączony z kołem zamachowym silnika',failure:'awaria uniemożliwia rozruch mimo sprawnego akumulatora',memory:'Rozrusznik uruchamia, ale nie ładuje.'}],
  [/filtr.{0,20}powiet/i,{name:'filtr powietrza',fn:'zatrzymuje pył przed dostaniem się do silnika',where:'znajduje się w układzie dolotowym',failure:'zabrudzenie ogranicza dopływ powietrza, zwiększa zużycie paliwa i może obniżyć moc',memory:'Czyste powietrze chroni cylindry i turbosprężarkę.'}],
  [/filtr.{0,20}olej/i,{name:'filtr oleju',fn:'usuwa zanieczyszczenia z oleju krążącego w układzie smarowania',where:'jest w obiegu oleju silnikowego lub hydraulicznego — zależnie od pytania',failure:'zatkanie lub uszkodzenie pogarsza smarowanie i przyspiesza zużycie podzespołów',memory:'Filtr chroni układ, ale nie zastępuje wymiany oleju.'}],
  [/chłodnic/i,{name:'chłodnica',fn:'oddaje ciepło z cieczy chłodzącej lub oleju do otoczenia',where:'jest w przepływie powietrza przedziału silnikowego',failure:'zabrudzenie lub nieszczelność prowadzi do przegrzewania',memory:'Chłodnica usuwa ciepło; zabrudzone lamele ograniczają chłodzenie.'}],
  [/mechanizm.{0,20}różnic/i,{name:'mechanizm różnicowy',fn:'umożliwia kołom jednej osi obracanie się z różnymi prędkościami podczas skrętu',where:'znajduje się w moście napędowym',failure:'usterka powoduje hałas, szarpanie lub problemy z przeniesieniem napędu',memory:'Mechanizm różnicowy pozwala kołom różnić się prędkością.'}],
  [/przekładni/i,{name:'przekładnia',fn:'zmienia prędkość obrotową, moment lub kierunek przenoszenia napędu',where:'jest elementem układu napędowego',failure:'zużycie objawia się hałasem, luzem, przegrzewaniem lub utratą napędu',memory:'Przekładnia zmienia parametry ruchu.'}],
  [/sworz/i,{name:'sworzeń',fn:'tworzy ruchome połączenie przegubowe elementów osprzętu',where:'występuje w połączeniach wysięgnika, ramienia, łyżki i siłowników',failure:'brak smarowania lub zabezpieczenia powoduje luzy, zużycie i ryzyko rozłączenia',memory:'Sworzeń łączy, tuleja prowadzi i przyjmuje zużycie.'}],
  [/tulej/i,{name:'tuleja',fn:'prowadzi sworzeń i stanowi wymienną powierzchnię współpracującą w przegubie',where:'jest osadzona w otworach połączeń ruchomych',failure:'zużycie zwiększa luzy i pogarsza precyzję pracy osprzętu',memory:'Tuleja zużywa się zamiast droższego elementu konstrukcyjnego.'}],
  [/zawór.{0,20}przelew|zawór.{0,20}bezpiecz/i,{name:'zawór przelewowy',fn:'ogranicza maksymalne ciśnienie i chroni układ hydrauliczny przed przeciążeniem',where:'łączy linię ciśnieniową ze zbiornikiem po przekroczeniu nastawy',failure:'zacięcie może powodować zbyt wysokie ciśnienie albo brak siły układu',memory:'Zawór przelewowy jest bezpiecznikiem ciśnienia.'}]
];

function machinePartInfo(text=''){
  return (MACHINE_PART_KNOWLEDGE.find(([rx])=>rx.test(text))||[])[1]||null;
}

function domainMechanism(text=''){
  const t=text.toLowerCase();
  if(/hydraul|olej|pompa|rozdzielacz|siłownik/.test(t))return 'Pompa wytwarza przepływ oleju, rozdzielacz kieruje go do odbiornika, a opór obciążenia powoduje wzrost ciśnienia. Odbiornik zamienia energię oleju na ruch.';
  if(/napęd|przekład|zwolnic|moment|obrot/.test(t))return 'Układ napędowy przekazuje moment od silnika przez kolejne przekładnie. Zmniejszenie prędkości obrotowej pozwala zwiększyć moment dostępny na kołach lub gąsienicach.';
  if(/chłodz|temperatur|termostat/.test(t))return 'Ciepło jest odbierane od silnika przez ciecz lub powietrze, a następnie oddawane do otoczenia. Prawidłowy przepływ i czysta chłodnica utrzymują temperaturę roboczą.';
  if(/elektr|akumulator|alternator|rozrusznik/.test(t))return 'Akumulator dostarcza energię przy rozruchu, rozrusznik obraca silnikiem, a alternator po uruchomieniu zasila instalację i doładowuje akumulator.';
  if(/hamul/.test(t))return 'Układ hamulcowy zamienia energię ruchu maszyny na ciepło i wytwarza siłę przeciwną do ruchu. Skuteczność zależy od stanu elementów, ciśnienia i regulacji.';
  return 'Prawidłowa odpowiedź opisuje zależność przyczyna → działanie elementu lub układu → skutek. Pozostałe warianty dotyczą innej funkcji albo odwracają tę zależność.';
}

function safetyExplanation(q,correct){
  const t=`${clean(q.q)} ${correct}`.toLowerCase();
  let hazard='uraz człowieka, niekontrolowany ruch maszyny lub uszkodzenie sprzętu';
  let rule='Najpierw usuń albo ogranicz bezpośrednie zagrożenie, następnie zabezpiecz maszynę i dopiero wykonuj dalsze czynności.';
  let practice='Operator przed ruchem sprawdza strefę, stabilność maszyny i możliwość bezpiecznego zatrzymania.';
  if(/podniesion|osprzęt|łyżk/.test(t)){hazard='nagłe opadnięcie osprzętu po awarii hydrauliki lub błędzie sterowania';rule='Nie wchodź pod podniesiony osprzęt bez przewidzianego zabezpieczenia mechanicznego.';practice='Samo wyłączenie silnika nie gwarantuje, że osprzęt nie opadnie.'}
  else if(/prąd|napięci|linia|poraż/.test(t)){hazard='porażenie lub przeskok łuku elektrycznego nawet bez dotknięcia przewodu';rule='Zachowaj odległość wynikającą z napięcia i procedur, a pracę uzgodnij z zarządcą sieci.';practice='Wysięgnik może wejść w strefę niebezpieczną mimo że kabina pozostaje daleko.'}
  else if(/pożar|pali się/.test(t)){hazard='rozprzestrzenienie pożaru, wybuch paliwa lub oleju i niekontrolowany ruch';rule='Zatrzymaj maszynę, opuść osprzęt, wyłącz silnik, ewakuuj ludzi i gaś tylko wtedy, gdy jest to bezpieczne.';practice='Gaszenie przed wyłączeniem napędu może zostawić dodatkowe źródło paliwa i ruchu.'}
  else if(/skar[pb]|wykop|klin odłamu|krawęd/.test(t)){hazard='załamanie gruntu i zsunięcie lub przewrócenie maszyny';rule='Zachowaj bezpieczną odległość od krawędzi wynikającą z rodzaju gruntu i geometrii wykopu.';practice='Grunt przy krawędzi może wyglądać stabilnie, ale być podcięty lub nawodniony.'}
  return {human:`Ta odpowiedź chroni przed zagrożeniem: ${hazard}.`,principle:rule,technical:`Zasada BHP nie jest formalnością — usuwa konkretną drogę powstania wypadku: ${hazard}.`,practice,tip:`Zapamiętaj: rozpoznaj zagrożenie → zabezpiecz ludzi i maszynę → dopiero działaj.`,trap:'Odpowiedź brzmiąca „szybko” lub „aktywnie” może być błędna, jeżeli pomija zabezpieczenie miejsca i maszyny.'};
}

function technologyExplanation(q,correct){
  const t=`${clean(q.q)} ${correct}`.toLowerCase();
  let sequence='ocena miejsca → ustawienie i zabezpieczenie maszyny → wykonanie ruchów roboczych → kontrola efektu → bezpieczne zakończenie';
  if(/załad/.test(t))sequence='ustaw maszynę i środek transportu → nabierz materiał → unieś tylko na potrzebną wysokość → obróć bez przechodzenia nad kabiną → wysyp kontrolowanie → wróć po kolejny cykl';
  else if(/wykop/.test(t))sequence='wyznacz obrys i sprawdź uzbrojenie → ustaw maszynę poza strefą utraty stateczności → odspajaj warstwami → odkładaj urobek bez przeciążania krawędzi → kontroluj wymiary i skarpę';
  else if(/zasyp/.test(t))sequence='sprawdź gotowość wykopu i instalacji → dobierz materiał → zasypuj warstwami → rozkładaj równomiernie → zagęszczaj zgodnie z wymaganiami → kontroluj poziom';
  else if(/plantow|równan|profilow/.test(t))sequence='wyznacz poziom lub spadek → wykonuj długie, płynne przejścia → zdejmuj niewielkie warstwy → kontroluj rzędne → popraw nierówności bez nadmiernego rozluźniania gruntu';
  return {human:`To pytanie sprawdza właściwą kolejność robót. Najprościej: ${sequence}.`,principle:'Najpierw przygotowanie i bezpieczeństwo, potem właściwa praca, na końcu kontrola efektu i zabezpieczenie maszyny.',technical:`Technologia robót wymaga zachowania kolejności: ${sequence}. Zmiana kolejności może pogorszyć stateczność, dokładność albo bezpieczeństwo.`,practice:'Egzaminator patrzy nie tylko na wynik końcowy, ale także na ustawienie maszyny, płynność, obserwację otoczenia i zbędne ruchy.',tip:`Kolejność: przygotuj → wykonaj → kontroluj → zakończ.`,trap:'Nie zaczynaj ruchu roboczego, zanim nie sprawdzisz otoczenia, podłoża i strefy pracy.'};
}

function operationExplanation(q,correct){
  const t=`${clean(q.q)} ${correct}`.toLowerCase();
  let consequence='przyspieszone zużycie, awarię podzespołu albo stworzenie zagrożenia podczas pracy';
  let action='wykonaj kontrolę w warunkach podanych przez producenta, porównaj wynik z zakresem dopuszczalnym i zareaguj na odchylenie';
  if(/olej/.test(t))consequence='brak smarowania, przegrzewanie, kawitację lub uszkodzenie pompy i elementów współpracujących';
  if(/filtr/.test(t))consequence='ograniczenie przepływu, spadek mocy, wzrost temperatury lub przedostanie się zanieczyszczeń do układu';
  if(/chłodz|temperatur/.test(t))consequence='przegrzanie silnika, utratę właściwości oleju i kosztowne uszkodzenie';
  if(/opon|gąsien/.test(t))consequence='pogorszenie stateczności, sterowności, nadmierne zużycie i ryzyko uszkodzenia układu jezdnego';
  return {human:`Chodzi o to, żeby wykryć problem przed rozpoczęciem pracy. Pominięcie tej czynności może spowodować ${consequence}.`,principle:'Obsługa codzienna ma trzy części: prawidłowe warunki kontroli, ocena wyniku i właściwa reakcja na nieprawidłowość.',technical:`Prawidłowo: ${action}. Nieprawidłowy wynik oznacza uzupełnienie właściwym środkiem, wyłączenie maszyny z pracy albo zgłoszenie usterki — zależnie od instrukcji.`,practice:'Drobny wyciek lub nietypowy hałas zauważony przed zmianą może zapobiec awarii w środku zadania.',tip:'Sprawdź → oceń → zareaguj. Samo spojrzenie bez decyzji nie jest obsługą.',trap:'Najczęstszy błąd to prawidłowo wskazać element, ale pominąć warunki pomiaru lub reakcję na zły wynik.'};
}

function principleExplanation(q,correct){
  const text=`${clean(q.q)} ${correct}`;
  const part=machinePartInfo(correct);
  if(part)return {human:`${part.name} ${part.fn}.`,principle:`Element rozpoznajesz po funkcji: ${part.fn}.`,technical:`${part.name}: ${part.fn}; ${part.where}.`,practice:`Gdy ten element nie działa prawidłowo, ${part.failure}.`,tip:part.memory,trap:'Nie wybieraj elementu tylko dlatego, że występuje w tej samej maszynie — musi wykonywać dokładnie funkcję opisaną w pytaniu.'};
  return {human:domainMechanism(text),principle:'Rozłóż mechanizm na trzy pytania: co dostarcza energię, co nią steruje i jaki element wykonuje pracę.',technical:domainMechanism(text),practice:'Na maszynie objaw usterki często wskazuje, na którym etapie łańcucha przekazywania energii wystąpił problem.',tip:'Źródło energii → sterowanie → odbiornik → efekt.',trap:'Odpowiedzi mogą nazywać elementy tego samego układu, ale każdy z nich ma inną rolę.'};
}

function machinePartExplanation(q,correct){
  const part=machinePartInfo(correct)||machinePartInfo(clean(q.q));
  if(part)return {human:`${part.name} służy do tego, że ${part.fn}.`,principle:`Pytanie rozpoznajesz po funkcji elementu: ${part.fn}.`,technical:`${part.name} ${part.where} i ${part.fn}.`,practice:`Objaw uszkodzenia: ${part.failure}.`,tip:part.memory,trap:'Nie myl elementów znajdujących się w tej samej okolicy maszyny — porównuj ich funkcje, nie nazwy.'};
  return {human:`Pytanie wymaga dopasowania nazwy elementu do funkcji opisanej w treści. Poprawny element to „${correct}”.`,principle:'Element maszyny identyfikuje się przez funkcję, miejsce w układzie i skutek jego działania.',technical:`„${correct}” jest poprawne, ponieważ jako jedyne odpowiada funkcji opisanej w pytaniu.`,practice:'Na maszynie wskaż element, powiedz co do niego dopływa, co z niego wychodzi i jaki ruch lub efekt powoduje.',tip:`Nazwa elementu → funkcja → miejsce w układzie → objaw awarii.`,trap:'Odpowiedź z tej samej grupy podzespołów nie jest automatycznie poprawna.'};
}

function typedExplanation(q,correct){
  const type=detectQuestionType(q);
  const data=type==='machine_part'?machinePartExplanation(q,correct):type==='safety'?safetyExplanation(q,correct):type==='technology'?technologyExplanation(q,correct):type==='operation'?operationExplanation(q,correct):principleExplanation(q,correct);
  const meta={machine_part:['🔧','Element maszyny'],principle:['⚙️','Zasada działania'],safety:['🦺','BHP i zagrożenie'],technology:['📏','Technologia robót'],operation:['🚜','Eksploatacja']}[type];
  return {...data,type,typeIcon:meta[0],typeLabel:meta[1]};
}

function typedDistractorReason(q,index,d){
  if(index===d.correctIndex)return 'to odpowiedź poprawna — pasuje do funkcji lub zasady opisanej w pytaniu.';
  const answer=answerText(q,index),part=machinePartInfo(answer),type=d.questionType;
  if(part)return `${part.name} ${part.fn}, więc nie realizuje funkcji wymaganej w tym pytaniu.`;
  if(type==='safety')return 'pomija wskazane zagrożenie, właściwe zabezpieczenie albo bezpieczną kolejność działania.';
  if(type==='technology')return 'ustawia czynności w złej kolejności albo pomija przygotowanie, kontrolę efektu lub bezpieczne zakończenie.';
  if(type==='operation')return 'nie zapewnia prawidłowych warunków kontroli, właściwej reakcji na wynik albo może doprowadzić do uszkodzenia.';
  if(type==='principle')return 'opisuje inny etap mechanizmu, inny kierunek przepływu energii albo myli przyczynę ze skutkiem.';
  return 'dotyczy innego elementu lub funkcji niż ta opisana w pytaniu.';
}

window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=teachingExplanation(q),st=learningStatusFor(q);
  const alternatives=(q.a||[]).map((answer,i)=>`<li class="${i===d.correctIndex?'goodText':''}"><b>${letter(i)}. ${escapeHtml(clean(answer))}</b><br><span>${i===d.correctIndex?'✅':'❌'} ${escapeHtml(answerReason(q,i,d))}</span></li>`).join('');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>Wyjaśnienie</b><span class="small">${d.label[0]} ${escapeHtml(d.label[1])}</span></div></div>
    <div class="assistant-correct"><span>✅ Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>💡 Dlaczego?</b><p>${escapeHtml(d.why)}</p></div>
    <div class="assistant-section memory-tip"><b>🧠 Zapamiętaj</b><p>${escapeHtml(d.memory)}</p></div>
    ${expanded?`<div class="assistant-section"><b>🔎 Odpowiedzi po kolei</b><ul class="answer-reasons">${alternatives}</ul></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'🔎 Dlaczego inne są złe?'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};

// === 7.3.0: wyjaśnienia z konkretnym powodem odrzucenia każdej odpowiedzi ===
// Poprzednia warstwa (7.1.0) dawała wszystkim błędnym odpowiedziom tę samą
// podpowiedź domenową, a wykrywanie negacji łapało „nie” wewnątrz słów
// (np. „konserwatora”, „nie później”), przez co prawdziwe składniki odpowiedzi
// złożonych („odpowiedź a i b”) były opisywane jako odwracające zasadę.
// Ta warstwa porównuje treść konkretnej odpowiedzi z treścią poprawnej:
// odpowiedzi złożone, liczby i jednostki, osoby/instytucje, dokumenty,
// terminy, antonimy, kwantyfikatory („zawsze/nigdy/tylko”) oraz odpowiedzi
// częściowo prawdziwe. Nie zmienia pytań, klucza, SRS ani Mentora.

function exNorm(text=''){return clean(text).toLowerCase().replace(/[„”"']/g,'');}
function exStrip(text=''){return clean(text).replace(/[.;,:]+$/,'');}
const EX_STOP=new Set('i oraz lub albo a w we na z ze do od po przed przy dla o u jest są to się nie że który która które tego tej tym jako przez pod nad między podczas'.split(' '));
function exTokens(text=''){return exNorm(text).replace(/[^a-ząćęłńóśźż0-9%°/]+/g,' ').split(' ').filter(w=>w.length>2&&!EX_STOP.has(w));}

// Odpowiedź złożona: „wszystkie odpowiedzi są poprawne”, „odpowiedź a i c”,
// „żadna z odpowiedzi”. Zwraca {kind:'all'|'none'|'letters', letters:[...]}.
function exCompound(text=''){
  const t=exNorm(text);
  if(/żadna|wszystkie.*nieprawidł|żaden z/.test(t))return {kind:'none',letters:[]};
  if(/wszystkie (odpowiedzi|warianty|powyższe)|wszystkie są (poprawne|prawidłowe)/.test(t))return {kind:'all',letters:[]};
  const m=t.match(/odpowied[źz]i?\s+([a-d](?:\s*(?:i|,|oraz)\s*[a-d])+)/);
  if(m)return {kind:'letters',letters:[...new Set(m[1].match(/[a-d]/g).map(c=>c.charCodeAt(0)-97))]};
  return null;
}

const EX_ROLES=[
  [/inspektor|organ.{0,20}dozoru|jednostk[aię].{0,20}dozoru|\budt\b|\btdt\b|\bwdt\b/,'inspektor właściwej jednostki dozoru technicznego','bada urządzenie i wydaje decyzje administracyjne'],
  [/konserwator/,'konserwator','wykonuje konserwację i przeglądy konserwacyjne oraz usuwa usterki'],
  [/operator|obsługując/,'operator (obsługujący)','obsługuje żuraw i wykonuje oględziny przed rozpoczęciem pracy'],
  [/eksploatując/,'eksploatujący','odpowiada za eksploatację urządzenia i składa wnioski do organu dozoru'],
  [/pracodawc/,'pracodawca','organizuje pracę i zapewnia bezpieczne warunki oraz uprawnione osoby'],
  [/producent/,'producent','określa parametry i zasady eksploatacji w instrukcji urządzenia'],
  [/serwis/,'serwis producenta','naprawia i reguluje urządzenie, ale nie zastępuje organu dozoru'],
  [/sygnalist/,'sygnalista','przekazuje operatorowi sygnały dotyczące ruchu ładunku'],
  [/hakow/,'hakowy','zaczepia i odczepia ładunek oraz dobiera zawiesia do masy ładunku'],
  [/kierownik budowy|kierownik robót/,'kierownik budowy/robót','nadzoruje organizację robót na budowie'],
  [/właściciel/,'właściciel urządzenia','posiada urządzenie, co samo w sobie nie daje uprawnień do jego obsługi ani badań']
];
function exRole(text=''){const t=exNorm(text);return EX_ROLES.find(([rx])=>rx.test(t))||null;}

const EX_DOCS=[
  [/dziennik konserwacji/,'dziennik konserwacji','wpisuje się do niego konserwację, przeglądy i usterki'],
  [/księg[aię] rewizyjn|książk[aię] rewizyjn/,'księga rewizyjna','gromadzi protokoły badań i decyzje organu dozoru'],
  [/instrukcj[aię] eksploatacji/,'instrukcja eksploatacji','określa zasady obsługi, parametry i granice pracy urządzenia'],
  [/instrukcj[aię] (stanowiskow|bhp)/,'instrukcja stanowiskowa/BHP','opisuje bezpieczne wykonywanie pracy na stanowisku'],
  [/protokół|protokołu/,'protokół','potwierdza wykonanie badania lub czynności i jej wynik'],
  [/decyzj[aię]/,'decyzja administracyjna','zezwala na eksploatację urządzenia albo jej zakazuje'],
  [/zaświadczeni[ea] kwalifikacyjn/,'zaświadczenie kwalifikacyjne','potwierdza kwalifikacje osoby do obsługi lub konserwacji'],
  [/deklaracj[aię] zgodności/,'deklaracja zgodności','potwierdza zgodność wyrobu z wymaganiami producenta/przepisów'],
  [/dziennik budowy/,'dziennik budowy','dokumentuje przebieg robót budowlanych'],
  [/bioz|plan bezpieczeństwa/,'plan BIOZ','opisuje zagrożenia i środki ochrony na budowie']
];
function exDoc(text=''){const t=exNorm(text);return EX_DOCS.find(([rx])=>rx.test(t))||null;}

const EX_ANTONYMS=[
  ['nie wolno','wolno','zakaz a pozwolenie'],['zabronione','dozwolone','zakaz a pozwolenie'],
  ['należy','nie należy','obowiązek a jego brak'],['musi','nie musi','obowiązek a jego brak'],
  ['wymagane','niewymagane','wymóg a brak wymogu'],['dopuszczalne','niedopuszczalne','dopuszczalność'],
  ['przed rozpoczęciem pracy','po zakończeniu pracy','moment czynności'],
  ['powyżej','poniżej','strona granicy'],['większa','mniejsza','kierunek porównania'],
  ['zwiększa','zmniejsza','kierunek zmiany'],['wzrasta','maleje','kierunek zmiany'],
  ['otwarty','zamknięty','stan elementu'],['włączony','wyłączony','stan urządzenia'],
  ['podnoszenie','opuszczanie','kierunek ruchu'],['maksymalny','minimalny','rodzaj granicy'],
  ['największy','najmniejszy','rodzaj granicy'],['zgodnie z ruchem wskazówek zegara','przeciwnie do ruchu wskazówek zegara','kierunek obrotu']
];
function exAntonym(answer,correct){
  const a=exNorm(answer),c=exNorm(correct);
  const has=(text,phrase)=>new RegExp(`(^|[^a-ząćęłńóśźż])${phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([^a-ząćęłńóśźż]|$)`).test(text);
  for(const [x,y,label] of EX_ANTONYMS){
    if(has(a,x)&&has(c,y)&&!has(c,x))return label;
    if(has(a,y)&&has(c,x)&&!has(a,x))return label;
  }
  return null;
}

function exNumber(text=''){
  const m=exNorm(text).replace(',','.').match(/(\d+(?:\.\d+)?)\s*(km\/h|m\/s|kg|cm|mm|m|t|%|°|stopni|dni|dzień|miesi[ąa]c\w*|lat\w*|rok\w*|godzin\w*|minut\w*)?/);
  if(!m)return null;
  let value=parseFloat(m[1]);let unit=m[2]||'';
  if(unit==='t'){value*=1000;unit='kg';}
  if(unit==='cm'){value/=100;unit='m';}
  if(unit==='mm'){value/=1000;unit='m';}
  return {value,unit,raw:m[0].trim()};
}

function exTimePhrase(text=''){
  const t=exNorm(text);
  const m=t.match(/(przed rozpoczęciem pracy|po zakończeniu pracy|każdorazowo|nie rzadziej niż [^,;]+|raz na [^,;]+|co \d+ [^,;]+|codziennie|raz w tygodniu|raz w miesiącu|raz na rok|bezterminowo|na wniosek[^,;]*)/);
  return m?m[1]:null;
}

// Kategoria wariantu w pytaniach o dozór — pozwala nazwać pomyłkę wprost.
function exDozorKind(text=''){
  const t=exNorm(text);
  if(/ograniczon|pełny|pełnym|uproszczon/.test(t))return 'formę dozoru';
  if(/okresow|odbiorcz|doraźn|kontroln/.test(t))return 'rodzaj badania';
  if(exRole(t))return 'osobę lub instytucję';
  if(/termin|raz na|co \d|miesi|lat|dni|beztermin/.test(t))return 'termin';
  if(exDoc(t))return 'dokument';
  return null;
}

// 7.6.2: konkretne wyjaśnienia tematyczne. Reguła działa tylko, gdy treść
// pytania naprawdę dotyczy tematu; wyjaśnienie nazywa mechanizm/zagrożenie
// i łączy je z poprawną odpowiedzią, zamiast doklejać szablon działu.
function specificExplanation(q,correct){
  const stem=clean(q.q),t=`${stem} ${correct}`.toLowerCase(),s=stem.toLowerCase();
  // 7.9.2: reguła tematyczna musi kończyć się zastosowaniem do TEGO pytania:
  // treść + poprawna odpowiedź + nazwane odrzucone warianty. Bez tego
  // wyjaśnienie było szablonem działu, a nie wyjaśnieniem pytania.
  const R=(why,memory)=>{
    if(!why.includes(correct)&&!why.includes(stem.replace(/[?:.]+$/,''))){
      const wrong=(q.a||[]).map((a,i)=>i).filter(i=>i!==Number(q.correct)).map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
      why=`${why} W pytaniu „${stem.replace(/[?:.]+$/,'')}” warunek ten spełnia: „${correct}”. Odrzuć: ${wrong} — żaden z tych wariantów nie spełnia warunku z treści.`;
    }
    if(memory&&!memory.includes(correct))memory=`${memory} Tutaj: ${correct}.`;
    return {why,memory};
  };
  // --- Żuraw: mechanizmy i zabezpieczenia ---
  if(/zerwan\w* liny/.test(s))return R(
    `Zabezpieczenie przed skutkami zerwania liny wodzącej należy do mechanizmu wodzenia, bo to on przesuwa wózek (wodzak) po wysięgniku. Po zerwaniu liny wózek mógłby ruszyć niekontrolowanie pod wpływem obciążenia — zabezpieczenie ma ten ruch zatrzymać. Mechanizmy obrotu, jazdy i podnoszenia wykonują inne ruchy, więc ich zabezpieczenia nie chronią przed ucieczką wózka. Prawidłowo: „${correct}”.`,
    'Zerwanie liny wodzącej → ucieczka wózka → zabezpieczenie w mechanizmie wodzenia.');
  if(/mechanizm wodzenia|wodzak/.test(s))return R(
    `Mechanizm wodzenia przesuwa wózek z hakiem wzdłuż wysięgnika poziomego, czyli zmienia wysięg. Nie podnosi ładunku (to mechanizm podnoszenia), nie obraca nadwozia i nie przesuwa całego żurawia. Dla tego pytania prawidłowe jest: „${correct}”.`,
    'Wodzenie = wózek po wysięgniku = zmiana wysięgu.');
  if(/mechanizm podnoszenia/.test(s))return R(
    `Mechanizm podnoszenia nawija i odwija linę nośną na bęben, więc podnosi i opuszcza hak z ładunkiem — zmienia wysokość, a nie wysięg ani kierunek pracy. Prawidłowo: „${correct}”.`,
    'Podnoszenie = hak góra/dół. Wysięg zostaje bez zmian.');
  if(/mechanizm jazdy/.test(s))return R(
    `Mechanizm jazdy przesuwa cały żuraw po torze lub podłożu. Zmienia położenie żurawia względem ładunku, ale nie jest mechanizmem obrotu, podnoszenia ani wodzenia. Prawidłowo: „${correct}”.`,
    'Jazda = cały żuraw zmienia miejsce.');
  if(/łącznik krańcowy|wyłącznik krańcowy|ogranicznik (ruchu|położenia)/.test(s))return R(
    `Łącznik krańcowy wyłącza napęd mechanizmu, zanim element ruchomy dojdzie do skrajnego położenia (np. zblocze do wysięgnika albo wózek do końca wysięgnika). Chroni przed uderzeniem i uszkodzeniem konstrukcji, ale nie zastępuje ogranicznika obciążenia. Prawidłowo: „${correct}”.`,
    'Krańcowy = stop przed końcem zakresu ruchu.');
  if(/blokada zerowa/.test(s))return R(
    `Blokada zerowa chroni przed niezamierzonym uruchomieniem mechanizmu po powrocie napięcia: po zaniku zasilania sterowanie wraca do położenia zerowego i ruch nie ruszy sam, dopóki operator świadomie nie zasteruje. Prawidłowo: „${correct}”.`,
    'Blokada zerowa: powrót napięcia ≠ samoczynny ruch.');
  if(/antykolizyjn|kolizyjn/.test(s))return R(
    `System antykolizyjny wykrywa zbliżanie się żurawi (lub żurawia do przeszkody) i ogranicza albo zatrzymuje ruchy grożące kolizją. Nie zwiększa udźwigu i nie zastępuje instrukcji pracy kolizyjnej ani obserwacji operatora. Prawidłowo: „${correct}”.`,
    'Antykolizja = wykryj zbliżenie → ogranicz ruch.');
  if(/przycisk.*stop|zatrzymani\w+ awaryjn/.test(s))return R(
    `Przycisk STOP awaryjnie zatrzymuje mechanizmy w sytuacji zagrożenia. To nie jest zwykłe wyłączenie robocze — po użyciu trzeba ustalić przyczynę i dopiero świadomie przywrócić sterowanie. Prawidłowo: „${correct}”.`,
    'STOP = awaryjny stop mechanizmów, potem przyczyna.');
  if(/hamul/.test(s))return R(
    `Hamulec mechanizmu utrzymuje element ruchomy w miejscu i zatrzymuje go po wyłączeniu napędu — przy podnoszeniu trzyma ładunek, przy obrocie zapobiega niekontrolowanemu obracaniu się nadwozia. Luzowanie hamulca bez potrzeby (np. przy wietrze) grozi niekontrolowanym ruchem. Prawidłowo: „${correct}”.`,
    'Hamulec trzyma ruch po wyłączeniu napędu.');
  if(/przelinowani/.test(s))return R(
    `Sposób przelinowania (liczba cięgien liny nośnej) zmienia przełożenie zblocza: więcej cięgien to większa siła udźwigu, ale mniejsza prędkość podnoszenia haka. Mniej cięgien — szybciej, ale słabiej. Na rysunku porównaj liczbę lin podtrzymujących zblocze. Prawidłowo: „${correct}”.`,
    'Więcej cięgien = mocniej i wolniej. Mniej = szybciej i słabiej.');
  if(/\blin[ayę]\b|\bliny\b|\bliną\b/.test(s)&&/żuraw|hak|zblocze|bęben|podnoszeni/.test(t))return R(
    `Lina nośna przenosi obciążenie z haka na bęben mechanizmu podnoszenia. Jej stan (pęknięte druty, korozja, odkształcenia, zużycie) decyduje o bezpieczeństwie — uszkodzona lina nie nadaje się do dalszej pracy, a wymiana cięgien nośnych wymaga badania doraźnego. Prawidłowo: „${correct}”.`,
    'Lina nośna = droga obciążenia hak → bęben. Uszkodzenie = stop.');
  if(/zblocze|hak\b/.test(s))return R(
    `Zblocze hakowe prowadzi linę nośną i przenosi obciążenie na hak. Hak musi mieć sprawne zabezpieczenie gardzieli, żeby zawiesie nie wypadło przy poluzowaniu. Prawidłowo: „${correct}”.`,
    'Zblocze prowadzi linę, hak trzyma zawiesie — gardziel zabezpieczona.');
  if(/zawiesi/.test(s))return R(
    `Zawiesie dobiera się do masy ładunku, środka ciężkości, punktów zaczepienia i kąta rozwarcia cięgien — im większy kąt, tym większe obciążenie każdego cięgna przy tej samej masie. Maksymalny dopuszczalny kąt rozwarcia cięgien to 120°, a dopuszczalne obciążenie robocze (DOR) zawiesia nie może być przekroczone, a uszkodzone zawiesie wycofuje się z użycia. Prawidłowo: „${correct}”.`,
    'Zawiesie: masa + środek ciężkości + kąt cięgien ≤ DOR.');
  if(/gest|sygnał\w* (ręczny|wykonywany)|sygnalist/.test(s))return R(
    `Gesty sygnalisty mają jedno, ustalone znaczenie, żeby operator nie zgadywał poleceń przy ładunku, którego sam nie widzi. Sygnał STOP obowiązuje zawsze i od każdej osoby. Prawidłowo: „${correct}”.`,
    'Gest sygnalisty = jedno znaczenie. STOP zawsze obowiązuje.');
  if(/wiatr|burz|wolnowiatrow/.test(s))return R(
    `Wiatr działa na wysięgnik i ładunek jak żagiel: zwiększa moment wywracający i utrudnia kontrolę nad ładunkiem. Granicę pracy określa producent w instrukcji (ładunki wielkogabarytowe przemieszcza się tylko do 10 m/s); po jej przekroczeniu pracę się przerywa, a żuraw ustawia w pozycji wolnowiatrowej (obrót zwolniony, wysięgnik ustawia się z wiatrem). Prawidłowo: „${correct}”.`,
    'Wiatr ponad limit producenta = stop pracy + pozycja wolnowiatrowa.');
  if(/diagram|wykres|tabel/.test(s)&&/udźwig|ładunk|mas[ayę]/.test(s))return R(
    `Z diagramu udźwigu czyta się w kolejności: konfiguracja żurawia (długość wysięgnika, balast, liczba cięgien) → wysięg → dopuszczalna masa dla tego wysięgu. Jeśli pytanie podaje masę zawiesia, trawersy lub zblocza, odejmij ją od odczytanej wartości — tyle wolno podnieść netto. Nie wolno interpolować „na oko” poza tabelę ani brać wartości dla krótszego wysięgu. Dla danych z pytania wynik to: „${correct}”.`,
    'Diagram: konfiguracja → wysięg → masa. Bez zgadywania poza tabelę.');
  // --- Pierwsza pomoc i pożar ---
  if(/\baed\b|defibrylator/.test(s))return R(
    `AED stosuje się przy nagłym zatrzymaniu krążenia: poszkodowany nie reaguje i nie oddycha prawidłowo. Urządzenie samo analizuje rytm serca i podpowiada głosowo, czy wykonać wyładowanie — ratownik nie decyduje o tym sam. Prawidłowo: „${correct}”.`,
    'AED: brak reakcji + brak prawidłowego oddechu → włącz i słuchaj poleceń.');
  if(/kręgosłup/.test(s))return R(
    `Przy podejrzeniu urazu kręgosłupa poszkodowanego się nie rusza i nie sadza — niepotrzebny ruch może uszkodzić rdzeń kręgowy. Wyjątkiem jest bezpośrednie zagrożenie życia (np. pożar) albo konieczność resuscytacji. Prawidłowo: „${correct}”.`,
    'Podejrzenie kręgosłupa = nie ruszaj, czekaj na służby.');
  if(/krwawieni|krwotok/.test(s))return R(
    `Silne krwawienie tamuje się przede wszystkim bezpośrednim uciskiem na ranę. Opaska uciskowa to rozwiązanie przy krwotoku z kończyny, którego nie da się opanować uciskiem. Prawidłowo: „${correct}”.`,
    'Krwotok: najpierw ucisk bezpośredni na ranę.');
  if(/oparzeni/.test(s))return R(
    `Oparzone miejsce schładza się chłodną (nie lodowatą) wodą przez kilkanaście minut i nie zrywa przyklejonej odzieży ani pęcherzy. Nie smaruje się oparzenia tłuszczem ani maściami przed oceną medyczną. Prawidłowo: „${correct}”.`,
    'Oparzenie: chłodna woda 10–20 min, nie zrywaj odzieży.');
  if(/porażon|porażeni/.test(s))return R(
    `Osoby porażonej prądem nie dotyka się, dopóki źródło prądu nie zostanie odłączone — ratownik stałby się kolejną ofiarą. Po odłączeniu sprawdza się przytomność i oddech, wzywa pomoc i w razie potrzeby rozpoczyna resuscytację. Prawidłowo: „${correct}”.`,
    'Porażenie: najpierw odłącz prąd, potem ratuj.');
  if(/pierwsz\w* pomoc|poszkodowan|resuscytacj|oddech|tętno/.test(s))return R(
    `W pierwszej pomocy liczy się kolejność: bezpieczeństwo ratownika → ocena przytomności i oddechu → wezwanie pomocy (112) → czynności ratujące życie. Nie wykonuje się czynności, które mogą pogorszyć stan poszkodowanego. Prawidłowo: „${correct}”.`,
    'Pierwsza pomoc: bezpieczeństwo → oddech → 112 → ratowanie.');
  if(/gaśnic|środk\w+ gaśnicz|gaszeni|pożar/.test(s))return R(
    `Środek gaśniczy dobiera się do rodzaju pożaru: woda nie nadaje się do urządzeń pod napięciem ani cieczy palnych, proszek i CO₂ stosuje się m.in. przy instalacjach elektrycznych. Przed gaszeniem maszyny zatrzymuje się silnik i ewakuuje ludzi. Prawidłowo: „${correct}”.`,
    'Gaśnica dobrana do pożaru; woda nigdy na prąd i ciecze palne.');
  // --- Linie energetyczne, wykopy, stateczność ---
  if(/lini\w+ (elektro)?energetyczn|napięci\w* znamionow/.test(s))return R(
    `Bezpieczna odległość od napowietrznej linii elektroenergetycznej rośnie wraz z napięciem znamionowym linii, bo łuk elektryczny może przeskoczyć bez dotknięcia przewodu. Odległość mierzy się od skrajnych przewodów do najbliższej części maszyny lub ładunku. Dla napięcia z pytania prawidłowe jest: „${correct}”.`,
    'Wyższe napięcie linii = większa wymagana odległość.');
  if(/klin\w* odłamu/.test(s))return R(
    `Klin odłamu to bryła gruntu przy ścianie wykopu, która może się oderwać i zsunąć do wykopu. Jego zasięg zależy od głębokości wykopu i kategorii gruntu — maszyna i składowany urobek muszą stać poza tym zasięgiem, z wymaganym zapasem. Prawidłowo: „${correct}”.`,
    'Klin odłamu: głębokość + kategoria gruntu → strefa zakazu przy krawędzi.');
  if(/wykop|skarp|kąt stoku/.test(s))return R(
    `Przy wykopie decydują: głębokość, kategoria gruntu, nachylenie skarpy i odległość maszyny oraz urobku od krawędzi. Zbyt stroma skarpa albo obciążenie przy krawędzi grożą osunięciem gruntu i zasypaniem. Prawidłowo: „${correct}”.`,
    'Wykop: grunt + głębokość + odległość od krawędzi.');
  if(/\brops\b/.test(s))return R(
    `ROPS to konstrukcja ochronna kabiny, która przy przewróceniu maszyny zachowuje przestrzeń przeżycia operatora. Działa tylko z zapiętym pasem bezpieczeństwa i sprawną, nieuszkodzoną ramą — pęknięta lub wygięta rama wymaga wymiany, nie prostowania. Prawidłowo: „${correct}”.`,
    'ROPS + pas = przestrzeń przeżycia przy przewróceniu.');
  if(/\bfops\b/.test(s))return R(
    `FOPS to konstrukcja chroniąca operatora przed spadającymi przedmiotami (np. kamieniami, elementami konstrukcji). Nie zastępuje ROPS przy przewróceniu maszyny — to dwie różne ochrony. Prawidłowo: „${correct}”.`,
    'FOPS = spadające przedmioty. ROPS = przewrócenie.');
  if(/statecznoś|przewróceni|utrat\w+ stateczności/.test(s))return R(
    `Stateczność maszyny zależy od położenia środka ciężkości względem podpór/kół: wysoko uniesiony ładunek, praca na pochyłości, skręt z ładunkiem i miękkie podłoże przesuwają środek ciężkości ku granicy wywrócenia. Prawidłowo: „${correct}”.`,
    'Środek ciężkości poza podporą = przewrócenie.');
  // --- Dokumenty, uprawnienia, obsługa ---
  if(/\bibwr\b/.test(s))return R(
    `IBWR to Instrukcja Bezpiecznego Wykonywania Robót — dokument dla konkretnych robót, z zagrożeniami i zasadami ich wykonywania. Operator ma się z nią zapoznać przed pracą, zwłaszcza w pasie drogowym i przy instalacjach. Prawidłowo: „${correct}”.`,
    'IBWR = Instrukcja Bezpiecznego Wykonywania Robót.');
  if(/\bbioz\b/.test(s))return R(
    `Plan BIOZ (bezpieczeństwa i ochrony zdrowia) opisuje zagrożenia na budowie i środki ochrony. Osoby pracujące na budowie mają się z nim zapoznać przed rozpoczęciem robót. Prawidłowo: „${correct}”.`,
    'BIOZ = plan bezpieczeństwa i ochrony zdrowia na budowie.');
  if(/instrukcj\w* (obsługi|eksploatacji)/.test(s))return R(
    `Instrukcja obsługi i eksploatacji producenta określa parametry maszyny, zakres obsług, granice pracy i zasady BHP dla tego konkretnego modelu. To ona rozstrzyga, gdy ogólna zasada nie wystarcza. Prawidłowo: „${correct}”.`,
    'Instrukcja producenta = parametry i granice tej maszyny.');
  if(/uprawnieni|zaświadczeni\w* kwalifikacyjn/.test(s))return R(
    `Uprawnienia operatora dotyczą konkretnej maszyny/urządzenia i zakresu z zaświadczenia kwalifikacyjnego — nie przenoszą się automatycznie na inne typy maszyn ani na poruszanie się po drogach publicznych. Prawidłowo: „${correct}”.`,
    'Uprawnienia = konkretna maszyna i zakres z zaświadczenia.');
  if(/obsług\w* codzienn|oględzin|przed rozpoczęciem pracy/.test(s))return R(
    `Obsługa codzienna i oględziny przed pracą mają wykryć usterkę, zanim maszyna ruszy do roboty. Stwierdzona niesprawność oznacza wstrzymanie pracy i zgłoszenie, a nie „dokończę zmianę i zgłoszę”. Prawidłowo: „${correct}”.`,
    'Oględziny przed pracą; usterka = stop i zgłoszenie.');
  if(/odmówi\w*|niesprawn|usterk/.test(s))return R(
    `Operator ma obowiązek odmówić pracy maszyną niesprawną albo w warunkach zagrażających bezpieczeństwu i zgłosić to przełożonemu. Kontynuowanie pracy „mimo usterki” przenosi ryzyko na operatora i osoby w zasięgu maszyny. Prawidłowo: „${correct}”.`,
    'Niesprawna maszyna = odmowa pracy + zgłoszenie.');
  // --- Układy maszyn ziemnych ---
  if(/rozdzielacz/.test(s))return R(
    `Rozdzielacz hydrauliczny kieruje olej z pompy do wybranego odbiornika (siłownika lub silnika hydraulicznego) i decyduje o kierunku ruchu. Sam nie wytwarza ciśnienia — ciśnienie rośnie, gdy przepływ napotyka opór obciążenia. Prawidłowo: „${correct}”.`,
    'Rozdzielacz kieruje olejem; pompa daje przepływ.');
  if(/siłownik|silnik\w* hydrauliczn/.test(s))return R(
    `Siłownik hydrauliczny zamienia ciśnienie oleju na ruch prostoliniowy, a silnik hydrauliczny — na ruch obrotowy. To odbiorniki układu: energię daje pompa, kierunek ustawia rozdzielacz. Prawidłowo: „${correct}”.`,
    'Siłownik = ruch prosty. Silnik hydrauliczny = obrót.');
  if(/pompa hydrauliczn|układ\w* hydrauliczn/.test(s))return R(
    `W układzie hydraulicznym pompa wytwarza przepływ oleju, rozdzielacz nim steruje, a siłownik lub silnik hydrauliczny wykonuje pracę. Ciśnienie pojawia się dopiero pod obciążeniem, a zawór przelewowy ogranicza je do bezpiecznej wartości. Prawidłowo: „${correct}”.`,
    'Pompa → rozdzielacz → odbiornik; zawór przelewowy pilnuje ciśnienia.');
  if(/olej|smarowani|filtr/.test(s))return R(
    `Olej i filtry decydują o smarowaniu i czystości układu: zły poziom, zła lepkość albo zapchany filtr przyspieszają zużycie i mogą uszkodzić pompę lub silnik. Poziom sprawdza się w warunkach podanych przez producenta, a zużyte oleje i filtry oddaje jako odpady niebezpieczne. Prawidłowo: „${correct}”.`,
    'Olej: poziom + lepkość + czysty filtr = smarowanie bez awarii.');
  if(/silnik\w* spalinow|rozrząd|chłodzeni|chłodnic/.test(s))return R(
    `Silnik spalinowy potrzebuje paliwa, powietrza, smarowania i chłodzenia. Układ rozrządu steruje napełnianiem cylindrów, a układ chłodzenia odprowadza ciepło — przegrzanie lub brak smarowania szybko kończą się uszkodzeniem. Prawidłowo: „${correct}”.`,
    'Silnik: paliwo + powietrze + smarowanie + chłodzenie.');
  if(/przekładni|zwolnic|moment\w* obrotow/.test(s))return R(
    `Przekładnia zmienia prędkość obrotową i moment: zwolnienie obrotów zwiększa moment na kołach/gąsienicach, a przyspieszenie go zmniejsza. Przekładnia hydrokinetyczna przenosi napęd przez olej i płynnie dopasowuje moment do obciążenia. Prawidłowo: „${correct}”.`,
    'Wolniej na wyjściu = większy moment.');
  if(/akumulator|alternator|rozrusznik|instalacj\w* elektryczn/.test(s))return R(
    `Akumulator magazynuje energię i zasila rozrusznik, rozrusznik obraca silnikiem przy uruchamianiu, a alternator po uruchomieniu zasila instalację i ładuje akumulator. Pomylenie tych ról to typowa pułapka. Prawidłowo: „${correct}”.`,
    'Akumulator magazynuje, rozrusznik kręci, alternator ładuje.');
  if(/opon|gąsienic|układ\w* jezdn/.test(s))return R(
    `Stan ogumienia/gąsienic wpływa na stateczność, sterowność i nacisk na podłoże. Nierówne ciśnienie w oponach przechyla maszynę i pogarsza stateczność, a uszkodzenie zagrażające bezpieczeństwu oznacza przerwanie pracy. Prawidłowo: „${correct}”.`,
    'Opony/gąsienice = stateczność i sterowność maszyny.');
  // --- Technologia robót ziemnych ---
  if(/humus/.test(s))return R(
    `Zdejmowanie humusu (warstwy urodzajnej gleby) to etap robót przygotowawczych: humus zdejmuje się i składuje osobno, żeby nie mieszać go z gruntem budowlanym i móc go później wykorzystać. Prawidłowo: „${correct}”.`,
    'Humus zdejmujemy najpierw i składujemy osobno.');
  if(/niwelacj|plantowani|profilowani/.test(s))return R(
    `Niwelacja i plantowanie polegają na wyrównaniu terenu do projektowanych rzędnych i spadków, długimi płynnymi przejściami i kontrolą poziomu. Celem jest płaska, przewidywalna powierzchnia, a nie samo „przegarnięcie” gruntu. Prawidłowo: „${correct}”.`,
    'Niwelacja = rzędne i spadki pod kontrolą, nie na oko.');
  if(/zagęszczani/.test(s))return R(
    `Zagęszczanie gruntu usuwa pustki powietrzne i zwiększa nośność podłoża. Wykonuje się je warstwami o grubości dobranej do sprzętu i rodzaju gruntu — jedna gruba warstwa nie zagęści się równomiernie. Prawidłowo: „${correct}”.`,
    'Zagęszczanie warstwami = nośne podłoże.');
  if(/odwodnieni|wody gruntowej/.test(s))return R(
    `Odwodnienie obniża poziom wody gruntowej (np. studniami depresyjnymi lub igłofiltrami), żeby wykop nie zalewał się i skarpy zachowały stateczność. Prawidłowo: „${correct}”.`,
    'Odwodnienie = suchy, stateczny wykop.');
  if(/urobek|załadun|składowani\w* urobku/.test(s))return R(
    `Urobek składuje się poza strefą klina odłamu i w bezpiecznej odległości od krawędzi wykopu, żeby jego ciężar nie obciążał skarpy. Przy załadunku nie przechodzi się łyżką nad kabiną pojazdu ani nad ludźmi. Prawidłowo: „${correct}”.`,
    'Urobek daleko od krawędzi; łyżka nigdy nad ludźmi i kabiną.');
  if(/piktogram|znak\w* (bezpieczeństwa|ostrzegawcz)|tablic\w* informacyjn/.test(s))return R(
    `Piktogram/znak bezpieczeństwa przekazuje jedną, ustaloną informację: zakaz, nakaz, ostrzeżenie albo informację ratunkową. Kolor i kształt znaku podpowiadają jego rodzaj, ale znaczenie jest konkretne. Prawidłowo: „${correct}”.`,
    'Piktogram = jedno ustalone znaczenie.');
  if(/sygnał ręczny/.test(s))return R(
    `Sygnały ręczne przy maszynach mają ustalone znaczenie, żeby operator i osoba kierująca rozumieli się bez słów, także w hałasie. Sygnał STOP obowiązuje zawsze. Prawidłowo: „${correct}”.`,
    'Sygnał ręczny = jedno znaczenie. STOP zawsze.');

  if(/przenosić osoby|podnoszeni\w+ (osób|ludzi)|kosz\w* (do|dla) (podnoszenia|przewozu) osób/.test(s))return R(
    `Żurawiem co do zasady nie przenosi się osób. Podnoszenie ludzi w koszu jest dopuszczalne tylko wyjątkowo — po uzgodnieniu i badaniu przez organ dozoru oraz gdy nie ma innego bezpiecznego dostępu do miejsca pracy. Sam zapas udźwigu takiego podnoszenia nie legalizuje. Prawidłowo: „${correct}”.`,
    'Osoby na żurawiu: zakaz; wyjątek tylko z uzgodnieniem i badaniem UDT.');
  if(/kolizyjn/.test(s)&&!/antykolizyjn/.test(s))return R(
    `Przy kolizyjnej pracy żurawi obowiązuje instrukcja pracy w warunkach kolizyjnych: określa strefy pracy i pierwszeństwo, a operator zapoznaje się z nią przed rozpoczęciem pracy. Bez ustalonego pierwszeństwa dwa wysięgniki mogą wejść w tę samą przestrzeń. Prawidłowo: „${correct}”.`,
    'Praca kolizyjna → instrukcja kolizyjna i pierwszeństwo ustalone z góry.');
  if(/dwa lub więcej żurawi|jednocześnie.*żuraw|współprac\w+ żurawi/.test(s))return R(
    `Wspólne podnoszenie ładunku przez dwa lub więcej żurawi to operacja szczególnego ryzyka: wymaga projektu/planu podnoszenia, koordynacji ruchów i nadzoru, a nie improwizacji operatorów. Prawidłowo: „${correct}”.`,
    'Dwa żurawie, jeden ładunek = plan i koordynacja, nie improwizacja.');
  if(/sztukowani\w+ lin|łączeni\w+ lin nośnych/.test(s))return R(
    `Lin nośnych żurawia nie sztukuje się prowizorycznie — połączenie zmienia wytrzymałość liny w nieprzewidywalny sposób. Uszkodzoną linę wymienia się na nową, zgodną z dokumentacją. Prawidłowo: „${correct}”.`,
    'Liny nośnej nie sztukujemy — wymiana na nową.');
  if(/zużyci\w+ haka|zapadk|gardziel/.test(s))return R(
    `Hak sprawdza się pod kątem zużycia gardzieli, pęknięć i sprawności zapadki zabezpieczającej zawiesie przed wypadnięciem. Graniczne parametry zużycia określa producent — po ich przekroczeniu hak wycofuje się z pracy. Prawidłowo: „${correct}”.`,
    'Hak: gardziel + zapadka + granice zużycia producenta.');
  if(/kontrol\w+ wzrokow|oględzin\w* (cięgien|lin|zawiesi)/.test(s))return R(
    `Kontrola wzrokowa cięgien, lin i urządzeń chwytających przed pracą ma wykryć pęknięte druty, korozję i odkształcenia, zanim ładunek zawiśnie na uszkodzonym elemencie. Prawidłowo: „${correct}”.`,
    'Przed pracą: wzrokowa kontrola lin i zawiesi.');
  if(/rysunek|obraz|przedstawion/.test(s)&&/prędkość|parametr/.test(s))return R(
    `Parametr odczytuje się z rysunku/tabeli dla dokładnie tej konfiguracji, którą podaje pytanie (np. olinowanie pojedyncze czy podwójne, długość wysięgnika). Zmiana konfiguracji zmienia wartość — nie przenoś wyniku z innego wariantu. Prawidłowo: „${correct}”.`,
    'Rysunek: najpierw konfiguracja, potem odczyt parametru.');
  if(/odpowiedzialn\w+ za bezpieczną eksploatację|odpowiada za bezpieczną/.test(s))return R(
    `Za bezpieczną eksploatację urządzenia odpowiada bezpośrednio obsługujący: to on wykonuje oględziny, pracuje zgodnie z instrukcją i przerywa pracę przy zagrożeniu. Prawidłowo: „${correct}”.`,
    'Bezpieczna eksploatacja = odpowiedzialność obsługującego.');
  if(/wchodzeni\w+ i schodzeni|zasada .trzypunktow/.test(s))return R(
    `Na maszynę wchodzi się i schodzi twarzą do maszyny, utrzymując trzy punkty podparcia (dwie ręce i noga albo dwie nogi i ręka). Nie skacze się z maszyny — większość urazów przy obsłudze to upadki z wysokości kabiny. Prawidłowo: „${correct}”.`,
    'Wchodzenie: twarzą do maszyny, trzy punkty podparcia, bez skoków.');
  if(/magazynowani\w+ maszyny|przechowywani\w+ maszyny/.test(s))return R(
    `Przy dłuższym magazynowaniu maszynę zabezpiecza się przed korozją i odciąża ogumienie/elementy sprężyste, żeby nie odkształciły się pod stałym obciążeniem. Prawidłowo: „${correct}”.`,
    'Magazynowanie: odciąż koła, zabezpiecz przed korozją.');
  if(/sorbent/.test(s))return R(
    `Sorbenty to materiały pochłaniające ciecze (np. rozlany olej lub paliwo), żeby zanieczyszczenie nie dostało się do gruntu i wody. Zużyty sorbent traktuje się jak odpad niebezpieczny. Prawidłowo: „${correct}”.`,
    'Sorbent pochłania rozlany olej; zużyty = odpad niebezpieczny.');
  if(/odzyskała przytomność|ofiara wypadku/.test(s))return R(
    `Osoba po wypadku, nawet jeśli odzyskała przytomność, może mieć urazy wewnętrzne lub wstrząs o opóźnionych objawach. Nie pozwala się jej odejść — namawia się do pozostania i wzywa pomoc medyczną. Prawidłowo: „${correct}”.`,
    'Po wypadku: zostań i czekaj na pomoc, nawet po odzyskaniu przytomności.');
  if(/odzież o intensywnej widzialności|kamizelk/.test(s))return R(
    `Przy robotach w pasie drogowym odzież o intensywnej widzialności ma sprawić, że kierowcy widzą pracownika z daleka; klasa odzieży rośnie wraz z prędkością i natężeniem ruchu. Prawidłowo: „${correct}”.`,
    'Droga szybsza = wyższa klasa widzialności odzieży.');
  if(/osprzęt\w* (wymienn|robocz)/.test(s))return R(
    `Wymienny osprzęt roboczy wolno stosować tylko, gdy producent maszyny dopuścił go do tej maszyny — niedopuszczony osprzęt zmienia stateczność i obciążenia konstrukcji. Prawidłowo: „${correct}”.`,
    'Osprzęt tylko dopuszczony przez producenta maszyny.');
  if(/grunt\w* kategorii|kategorii gruntu|spulchnieni/.test(s))return R(
    `Kategoria gruntu określa trudność odspajania: grunty lekkie (kategoria I) kopie się bez spulchniania, twardsze wymagają spulchnienia lub innego osprzętu. Prawidłowo: „${correct}”.`,
    'Wyższa kategoria gruntu = trudniejsze odspajanie.');
  // --- 7.9.2: konkretne wyjaśnienia dla pytań z dawnym ogólnym fallbackiem ---
  if(/masa \d+ (kartonów|opakowań)|masa netto|metr sześcienny stali|pasmo|pasmach liny/.test(s))return R(
    `To zadanie rachunkowe: masę całkowitą liczysz jako liczbę sztuk × masa jednej sztuki, a przy linach obciążenie dzieli się na pasma. Dla wody 1000 l ≈ 1000 kg, a 1 m³ stali waży w przybliżeniu 8 t. Wynik dla danych z pytania: „${correct}”.`,
    `Licz, nie zgaduj: sztuki × masa / pasma → ${correct}.`);
  if(/połączeń (nie)?rozłącznych|połączenia (spawane|gwintowe)/.test(s))return R(
    `Połączenie rozłączne da się rozebrać bez niszczenia elementów (np. gwintowe, sworzniowe), a nierozłączne łączy na stałe (spawane, zgrzewane, nitowane). Dlatego prawidłowe jest: „${correct}”.`,
    'Rozłączne = rozbieralne (gwint). Nierozłączne = na stałe (spaw).');
  if(/instalacja odgromowa/.test(s))return R(
    `Żuraw wieżowy jest wysoką konstrukcją stalową, więc instalacja odgromowa chroni urządzenie i operatora przed skutkami wyładowania atmosferycznego. Prawidłowo: „${correct}”.`,
    'Wysoki żuraw = instalacja odgromowa wymagana.');
  if(/kandydat na obsługującego|ukończone 18 lat/.test(s))return R(
    `Obsługujący urządzenie techniczne musi być pełnoletni i spełniać wymagania zdrowotne oraz kwalifikacyjne. Granica wieku w tym pytaniu to: „${correct}”.`,
    'Kandydat na obsługującego: minimum 18 lat.');
  if(/komisja egzaminacyjna powiadamia|wyniku egzaminu/.test(s))return R(
    `Wynik egzaminu ogłasza komisja osobie zainteresowanej bezpośrednio po egzaminie — nie trzeba czekać na pismo, żeby poznać wynik. Prawidłowo: „${correct}”.`,
    'Wynik egzaminu: bezpośrednio po egzaminie.');
  if(/nie należą do zakresu obowiązków obsługującego|do zakresu obowiązków operatora nie należy|niewielkich napraw/.test(s))return R(
    `Obsługujący obsługuje urządzenie, wykonuje oględziny i zgłasza usterki, ale nie wykonuje napraw — nawet niewielkich i nawet jeśli ma wykształcenie. Naprawy należą do konserwatora lub zakładu uprawnionego. Prawidłowo: „${correct}”.`,
    'Operator obsługuje i zgłasza; naprawia konserwator/zakład uprawniony.');
  if(/naprawę i modernizację|zakład uprawniony/.test(s))return R(
    `Naprawę i modernizację urządzenia technicznego wykonuje zakład uprawniony, bo ingerencja w konstrukcję lub parametry wpływa na bezpieczeństwo i wymaga uprawnień oraz dokumentacji. Prawidłowo: „${correct}”.`,
    'Naprawa/modernizacja UTB = zakład uprawniony.');
  if(/niebezpieczne uszkodzenie/.test(s))return R(
    `Niebezpieczne uszkodzenie to nieprzewidziane uszkodzenie, po którym urządzenie nie nadaje się do eksploatacji albo dalsza praca grozi wypadkiem. To nie jest zwykłe zużycie eksploatacyjne. Prawidłowo: „${correct}”.`,
    'Niebezpieczne uszkodzenie = urządzenie nie nadaje się do pracy.');
  if(/nieszczęśliwy wypadek to/.test(s))return R(
    `Nieszczęśliwy wypadek to nagłe zdarzenie powodujące obrażenia ciała lub śmierć — liczy się nagłość i skutek zdrowotny, nie sama awaria sprzętu. Prawidłowo: „${correct}”.`,
    'Wypadek = nagłe zdarzenie + obrażenia lub śmierć.');
  if(/odpowiedzialnym za zapewnienie właściwej obsługi|zapewnienie właściwej obsługi i konserwacji/.test(s))return R(
    `Za zapewnienie właściwej obsługi i konserwacji odpowiada eksploatujący urządzenie: organizuje obsługę, konserwację, przeglądy i dokumentację. Operator odpowiada za bezpieczną pracę na zmianie, ale nie zastępuje eksploatującego. Prawidłowo: „${correct}”.`,
    'Obsługę i konserwację zapewnia eksploatujący.');
  if(/dwóch lub więcej utb|dwa lub więcej utb/.test(s))return R(
    `Podnoszenie ładunku dwoma lub więcej urządzeniami jest dopuszczalne tylko na podstawie szczegółowych warunków eksploatacji opracowanych przez eksploatującego: podział obciążenia, sygnalizacja, kolejność ruchów i odpowiedzialność muszą być ustalone przed pracą. Prawidłowo: „${correct}”.`,
    'Dwa UTB = tylko ze szczegółowymi warunkami eksploatacji.');
  if(/przebywanie osób pod ładunkiem/.test(s))return R(
    `Pod przenoszonym ładunkiem nie wolno przebywać nigdy — zerwanie zawiesia, zsunięcie ładunku albo błąd operatora nie dają czasu na ucieczkę. Prawidłowo: „${correct}”.`,
    'Pod ładunkiem: zawsze niedozwolone. Bez wyjątków.');
  if(/przemieszczanie osób w koszu|koszu za pomocą żurawia/.test(s))return R(
    `Żuraw nie jest urządzeniem do przewozu osób. Kosz stosuje się tylko wyjątkowo, gdy nie da się osiągnąć miejsca pracy urządzeniami przeznaczonymi do dostępu osób, i na szczegółowych warunkach. Prawidłowo: „${correct}”.`,
    'Kosz na żurawiu = ostateczność, nie normalny transport osób.');
  if(/szkic sytuacyjny/.test(s))return R(
    `Szkic sytuacyjny pokazuje usytuowanie żurawia względem obiektów, przeszkód i stref zagrożenia. Nie jest projektem budowlanym, więc nie wymaga pieczątki i uprawnień budowlanych sporządzającego. Prawidłowo: „${correct}”.`,
    'Szkic sytuacyjny = położenie i zagrożenia, nie projekt budowlany.');
  if(/terminy przeglądów konserwacyjnych|przeglądów konserwacyjnych żurawi/.test(s))return R(
    `Przeglądy konserwacyjne żurawi wieżowych wykonuje się w terminach z rozporządzenia i instrukcji producenta — w tym pytaniu co 30 dni, o ile wytwórca nie określi inaczej. Prawidłowo: „${correct}”.`,
    'Przegląd konserwacyjny żurawia: co 30 dni, chyba że producent inaczej.');
  if(/torowiska żurawi.*kontrolowane|torowisk/.test(s)&&/codziennie|kontrol/.test(s))return R(
    `Torowisko sprawdza codziennie operator żurawia przed pracą: szyny, podkłady, odboje, kleszcze i przeszkody na drodze jazdy. Prawidłowo: „${correct}”.`,
    'Torowisko codziennie kontroluje operator.');
  if(/przekroczenia resursu|resursu żurawia/.test(s))return R(
    `Po przekroczeniu resursu dalsza eksploatacja wymaga przeglądu specjalnego oceniającego stan konstrukcji i mechanizmów. Do czasu tego przeglądu obowiązuje zasada z pytania: „${correct}”.`,
    'Resurs przekroczony → przegląd specjalny decyduje o dalszej pracy.');
  if(/zagrożenia dla życia.*inspektor|inspektor.*wstrzymując/.test(s))return R(
    `Gdy inspektor stwierdzi zagrożenie dla życia, zdrowia, mienia lub środowiska, wydaje decyzję wstrzymującą eksploatację urządzenia. To decyzja administracyjna, nie ustna uwaga. Prawidłowo: „${correct}”.`,
    'Zagrożenie stwierdzone przez inspektora = decyzja wstrzymująca eksploatację.');
  if(/który z rys.*przedstawia żuraw|rysunek przedstawia żuraw|górnoobrotowy/.test(s))return R(
    `Rodzaj żurawia rozpoznajesz po konstrukcji: położeniu mechanizmu obrotu (górno-/dolnoobrotowy) i rodzaju wysięgnika (poziomy, wychylny, łamany). Dla rysunku z pytania prawidłowe jest: „${correct}”.`,
    'Żuraw z rysunku: obrót + rodzaj wysięgnika = typ.');
  if(/wysięg żurawia to|wysięg.*osi haka|różnica pomiędzy wysięgiem a wysięgnikiem|długość wysięgu.*określić|wysięg minimalny|wysięg maksymalny/.test(s))return R(
    `Wysięg to parametr: pozioma odległość od osi obrotu żurawia do pionowej osi haka. Wysięgnik to element konstrukcji. Aktualny wysięg operator odczytuje ze wskaźników/urządzeń elektronicznych żurawia, a wartości graniczne wynikają z budowy wysięgnika i konfiguracji. Prawidłowo: „${correct}”.`,
    'Wysięg = parametr (promień haka). Wysięgnik = konstrukcja.');
  if(/wysokość podnoszenia żurawia/.test(s))return R(
    `Wysokość podnoszenia to odległość pionowa od poziomu ustawienia żurawia do urządzenia chwytającego w najwyższym położeniu. Nie myl jej z długością wysięgnika ani wysokością wieży. Prawidłowo: „${correct}”.`,
    'Wysokość podnoszenia = pion: podłoże → hak na górze.');
  if(/pierścień ślizgowy|złącze obrotowe/.test(s))return R(
    `Elektryczny pierścień ślizgowy (złącze obrotowe) przenosi zasilanie i sygnały między nieruchomą a obracającą się częścią żurawia, dzięki czemu obrót nie skręca kabli. Prawidłowo: „${correct}”.`,
    'Pierścień ślizgowy = zasilanie mimo obrotu, bez skręcania kabli.');
  if(/ustroju nośnego|konstrukcji ustroju/.test(s))return R(
    `Ustrój nośny to konstrukcja przenosząca obciążenia: wieża, wysięgnik, przeciwwysięgnik i podstawa. Wysięg nie jest elementem konstrukcji, tylko parametrem pracy. Prawidłowo: „${correct}”.`,
    'Ustrój nośny = konstrukcja. Wysięg = parametr, nie element.');
  if(/pękniętych drutów|kryteria zużycia lin|zużycia lin|średnicy.*liny|rdzenia liny|splotki liny|lina nieodkrętna|styk drutów/.test(s))return R(
    `Zużycie liny ocenia się po liczbie pękniętych drutów, korozji, deformacji i zmniejszeniu średnicy (wytarcie powierzchni albo uszkodzenie rdzenia daje miejscowe zwężenie). Dopuszczalną liczbę pękniętych drutów określa producent/instrukcja. Lina nieodkrętna ma warstwy splotek przeciwzwite, więc nie obraca ładunku. Prawidłowo: „${correct}”.`,
    'Lina: pęknięte druty + korozja + deformacja + średnica. Limity od producenta.');
  if(/karta haka/.test(s))return R(
    `Karta haka to dokument kontroli zużycia haka: zapisuje pomiary gardzieli i stan haka w czasie, żeby wyłapać rozgięcie zanim hak stanie się niebezpieczny. Prawidłowo: „${correct}”.`,
    'Karta haka = historia pomiarów zużycia haka.');
  if(/kolumna obrotowa|wieniec jest częścią/.test(s))return R(
    `Kolumna obrotowa i wieniec należą do mechanizmu obrotu: umożliwiają obracanie nadwozia z wysięgnikiem wokół osi pionowej. Prawidłowo: „${correct}”.`,
    'Kolumna/wieniec = mechanizm obrotu.');
  if(/łącznik główny zasilania/.test(s))return R(
    `Łącznik główny zasilania musi dać się trwale zablokować w pozycji wyłączonej (np. kłódką), żeby nikt nie załączył żurawia podczas konserwacji. Prawidłowo: „${correct}”.`,
    'Łącznik główny: wyłącz + zablokuj kłódką.');
  if(/łącznik zatrzymania|wyłącznik bezpieczeństwa|komendę „stop”|sygnał awaryjnego|sygnał „stop”|komendy „stop”/.test(s))return R(
    `STOP to zatrzymanie awaryjne: przycisk jest czerwony, wystaje ponad obudowę i po wciśnięciu pozostaje zablokowany do świadomego odblokowania. Sygnał STOP ma prawo pokazać każda osoba i operator reaguje na niego od każdej sygnalizującej osoby. Prawidłowo: „${correct}”.`,
    'STOP: czerwony, wystający, blokuje się. Pokazać może każdy.');
  if(/łączniki bezpieczeństwa|zabezpieczenia typu|zabezpieczeniami typu|zabezpieczenia stosowane w hakach|nakrętki haka|zawleczek/.test(s))return R(
    `Zabezpieczenia mechaniczne to m.in. zawleczki, sworznie, zderzaki, odboje, osłony i zapadka gardzieli haka; elektryczne to łączniki krańcowe, ograniczniki obciążenia i STOP. Nakrętkę haka zabezpiecza się przed odkręceniem np. kołkiem rozprężnym. Prawidłowo: „${correct}”.`,
    'Mechaniczne = zawleczki/zderzaki/zapadka. Elektryczne = krańcowe/ogranicznik/STOP.');
  if(/prędkość podnoszenia haka|ilość pasm/.test(s))return R(
    `Prędkość haka zależy od liczby pasm liny w zbloczu: więcej pasm to większy udźwig, ale wolniejsze podnoszenie przy tej samej prędkości liny na bębnie. Prawidłowo: „${correct}”.`,
    'Więcej pasm = większy udźwig, wolniejszy hak.');
  if(/nastawniki|sterowniki są elementami|urządzenia sterujące ruchami|kasety sterującej|pulpitu sterującego|sterowania radiowego|stanowisko sterowania|ruchy.*odwrotne.*dźwigni/.test(s))return R(
    `Nastawniki sterują mechanizmami bezpośrednio, sterowniki pośrednio (przez styczniki/przekaźniki). Elementy sterujące muszą wymagać podtrzymania i po zwolnieniu samoczynnie wracać do położenia zerowego, oznaczenia muszą zgadzać się z kierunkiem ruchu, a przy sterowaniu radiowym rozpoczęcie ruchu sygnalizuje się dźwiękowo. Dwa stanowiska nie mogą sterować równocześnie. Prawidłowo: „${correct}”.`,
    'Sterowanie: podtrzymanie + powrót do zera + zgodne oznaczenia.');
  if(/zblocze, w którym|przedstawione na rysunku jest|posadowienie żurawia|łapy oporowe/.test(s))return R(
    `Element z rysunku rozpoznajesz po funkcji: zblocze z przepiętym krążkiem zmienia olinowanie i udźwig, posadowienie może być na torowisku, ramie krzyżowej albo fundamencie, a łapy oporowe występują w żurawiach szynowych. Dla rysunku z pytania prawidłowe jest: „${correct}”.`,
    'Rysunek: funkcja elementu decyduje o nazwie.');
  if(/regeneracji haka|zużycie eksploatacyjne haka|rozgięcie gardzieli/.test(s))return R(
    `Haka nie wolno spawać ani nagrzewać w celu regeneracji — dopuszczalne jest tylko zeszlifowanie zadziorów. Rozgięcie gardzieli powyżej 5% wartości nominalnej to nadmierne zużycie i hak idzie do wymiany. Prawidłowo: „${correct}”.`,
    'Hak: bez spawania. Gardziel +5% = wymiana.');
  if(/wychylenie dźwigni/.test(s))return R(
    `Kierunek wychylenia dźwigni odpowiada kierunkowi ruchu mechanizmu zgodnie z oznaczeniami pulpitu — w tym pytaniu wychylenie w podanym kierunku załącza: „${correct}”. Ruchy odwrotne do oznaczeń oznaczają odmowę pracy do naprawy.`,
    'Dźwignia: kierunek = ruch z oznaczenia pulpitu.');
  if(/blokada krzyżowa/.test(s))return R(
    `Blokada krzyżowa zabezpiecza przed jednoczesnym uruchomieniem dwóch mechanizmów, których wspólna praca byłaby niebezpieczna albo przeciążała napęd. Prawidłowo: „${correct}”.`,
    'Blokada krzyżowa = nie dwa mechanizmy naraz.');
  if(/przymarznięt|trwale związane z podłożem/.test(s))return R(
    `Ładunku przymarzniętego lub trwale związanego z podłożem nie wolno podnosić: siła odrywania jest nieznana, a nagłe uwolnienie może przewrócić żuraw. Operator odmawia podnoszenia. Prawidłowo: „${correct}”.`,
    'Przymarznięty ładunek = odmowa podnoszenia.');
  if(/działanie ograniczników|sprawdzania łączników krańcowych z obciążeniem|test funkcjonalny|krańcowego podnoszenia|krańcowego mechanizmu jazdy/.test(s))return R(
    `Ograniczniki i łączniki krańcowe sprawdza się bez obciążenia, zawsze przed rozpoczęciem eksploatacji. Po zadziałaniu krańcowego podnoszenia wyłączony jest ruch podnoszenia haka, a zderzak nie powinien uderzać w odbój. Sprawdzanie krańcowych z obciążeniem jest zabronione. Prawidłowo: „${correct}”.`,
    'Krańcowe sprawdzaj bez obciążenia, przed pracą.');
  if(/bezpieczne zejście z górnej części|sprzętu ratowniczego/.test(s))return R(
    `Gdy drabinki nie pozwalają bezpiecznie zejść z żurawia w sytuacji zagrożenia, operator korzysta ze specjalnego sprzętu ratowniczego z wyposażenia żurawia. Prawidłowo: „${correct}”.`,
    'Ewakuacja z żurawia = sprzęt ratowniczy, nie skok i nie lina ładunkowa.');
  if(/haku dwurożnym/.test(s))return R(
    `Na haku dwurożnym ładunek zawiesza się tak, aby oba rogi były równomiernie obciążone — obciążenie jednego rogu grozi zsunięciem zawiesia i uszkodzeniem haka. Prawidłowo: „${correct}”.`,
    'Hak dwurożny: oba rogi równomiernie obciążone.');
  if(/pęknięcie splotki|zagięcie liny/.test(s))return R(
    `Pęknięta splotka albo trwałe zagięcie liny to uszkodzenie dyskwalifikujące: łagodnie opuść ładunek w bezpieczne miejsce, przerwij pracę i powiadom przełożonego. Prawidłowo: „${correct}”.`,
    'Uszkodzona lina: opuść ładunek, stop, zgłoś.');
  if(/moment skręcający|rozbujania ładunku|wahaniom.*ładunków/.test(s))return R(
    `Gwałtowne ruszanie i zatrzymywanie obrotu skręca wieżę i rozbuja ładunek. Operator wykonuje ruchy wygaszające wahania, a dużym gabarytowo ładunkom zapobiega linami asekuracyjnymi. Prawidłowo: „${correct}”.`,
    'Obrót płynnie; wahania wygaszaj, duże ładunki asekuruj linami.');
  if(/wskaźnik momentu|wskaźnik.*nieprawidłowo/.test(s))return R(
    `Niesprawny wskaźnik/ogranicznik momentu obciążenia oznacza brak kontroli nad granicą udźwigu — operator zaprzestaje eksploatacji i zgłasza to przełożonemu. Prawidłowo: „${correct}”.`,
    'Niesprawny ogranicznik = stop eksploatacji.');
  if(/pasy bezpieczeństwa.*zapinać|fotel.*pasy/.test(s))return R(
    `Jeśli fotel operatora ma pasy bezpieczeństwa, zapina się je zawsze — chronią przy przewróceniu lub gwałtownym ruchu kabiny. Prawidłowo: „${correct}”.`,
    'Pasy w kabinie: zawsze zapięte.');
  if(/kojarzenie ruchów mechanizmu obrotu i wodzenia/.test(s))return R(
    `Kojarzenie obrotu z wodzeniem jest możliwe i przyspiesza pracę, bo oba ruchy są sterowane niezależnie. Inaczej jest z jazdą całego żurawia po torowisku — tej nie łączy się z obrotem. Prawidłowo: „${correct}”.`,
    'Obrót + wodzenie: wolno. Obrót + jazda żurawia: nie wolno.');
  if(/kontrolę wzrokową.*przed każdym|kryteria prawidłowego działania łączników/.test(s))return R(
    `Kontrolę wzrokową cięgien i urządzeń chwytających wykonuje się przed każdym rozpoczęciem pracy, a kryteria działania łączników określa producent żurawia. Prawidłowo: „${correct}”.`,
    'Kontrola cięgien przed każdą pracą; kryteria od producenta.');
  if(/ładunek można odłożyć poza zasięgiem|ładunek zawieszony na haku|banerów reklamowych|ograniczonej widoczności|pomiędzy wznoszonym budynkiem/.test(s))return R(
    `Ładunku nie zostawia się bez nadzoru ani nie odkłada poza zasięgiem żurawia. Banery na konstrukcji wolno montować tylko w miejscach i wielkości określonych przez producenta, a przy ograniczonej widoczności obowiązują szczegółowe warunki i sygnalizacja. Prawidłowo: „${correct}”.`,
    'Ładunek zawsze pod nadzorem i w zasięgu; banery tylko wg producenta.');
  if(/odboje w żurawiu/.test(s))return R(
    `Odboje ograniczają skrajne położenie mechanizmu jazdy żurawia po torowisku i współpracują ze zderzakami. Prawidłowo: „${correct}”.`,
    'Odboje = koniec toru jazdy żurawia.');
  if(/segmencie wysięgnika|segmencie.*wysięgu|dołożeniu segmentu/.test(s))return R(
    `Zmiana konfiguracji wysięgnika w granicach przewidzianych przez producenta nie wymaga nowego badania technicznego, o ile wykonano ją zgodnie z instrukcją i dokumentacją. Prawidłowo: „${correct}”.`,
    'Konfiguracja wg producenta ≠ nowe badanie techniczne.');
  if(/połączeń śrubowych|oceny stanu technicznego mechanizmu obrotu/.test(s))return R(
    `Przy ocenie połączeń śrubowych wieży i mechanizmu obrotu operator sprawdza kompletność połączeń oraz brak uszkodzeń i odkształceń śrub. Brakująca śruba to usterka, nie drobiazg. Prawidłowo: „${correct}”.`,
    'Śruby wieży: kompletne, bez uszkodzeń i odkształceń.');
  if(/pomiędzy wznoszonym|dostęp do kabiny|praca po zmroku|braku możliwości obserwacji|agregatu prądotwórczego/.test(s))return R(
    `Praca w warunkach szczególnych wymaga zabezpieczeń: oświetlenia zapewniającego pełną widoczność po zmroku, szczegółowych warunków przy braku obserwacji całej drogi ładunku, a dostęp do kabiny powyżej 80 m zapewnia dźwig lub inne urządzenie. Zasilanie z agregatu jest dozwolone przy zachowaniu parametrów. Prawidłowo: „${correct}”.`,
    'Warunki szczególne = oświetlenie, procedury i dostęp zgodny z przepisami.');
  if(/temperaturach ujemnych.*pierwszy ruch|rozpoczęcie ruchu podnoszenia/.test(s))return R(
    `Przy ujemnych temperaturach pierwszy ruch mechanizmu podnoszenia wykonuje się hakiem w dół, a podnoszenie ładunku zaczyna się z minimalną prędkością aż do oderwania ładunku od podłoża. Prawidłowo: „${correct}”.`,
    'Mróz: pierwszy ruch hak w dół. Start podnoszenia: minimalna prędkość.');
  if(/sprawdzenie blokady zerowej/.test(s))return R(
    `Blokadę zerową sprawdza się, ustawiając mechanizmy poza strefami krańcowymi i wyłączając zasilanie/stycznik: po powrocie napięcia żaden ruch nie może ruszyć samoczynnie. Prawidłowo: „${correct}”.`,
    'Test blokady zerowej: zanik i powrót napięcia bez samoczynnego ruchu.');
  if(/ubytków gruntu|awarii.*podniesionym ładunkiem|pęknięcia konstrukcji/.test(s))return R(
    `Ubytek gruntu pod podporą, awaria z podniesionym ładunkiem i pęknięcie konstrukcji to sytuacje stop: przerwij pracę, zabezpiecz urządzenie i ładunek, zawiadom przełożonego/eksploatującego i zażądaj sprawdzenia przez uprawnione osoby. Prawidłowo: „${correct}”.`,
    'Grunt/awaria/pęknięcie: stop, zabezpiecz, zgłoś.');
  if(/konfiguracje długości wysięgnika|przeciwwysięgnika|pojemnika na beton/.test(s))return R(
    `Wartości z rysunku/tabeli odczytujesz dla konkretnej konfiguracji żurawia: długości wysięgnika, przeciwwysięgnika i rodzaju osprzętu. Prędkość przy pojemniku na beton z podestem jest ograniczona do wartości z pytania. Prawidłowo: „${correct}”.`,
    'Rysunek żurawia: konfiguracja decyduje o wymiarach i prędkościach.');
  if(/osprzętu do podnoszenia|kąt.*β|kąta wierzchołkowego/.test(s))return R(
    `Osprzęt dobiera się do rodzaju ładunku i sposobu chwytania (blacha, dźwigary, palety, pręty), a wraz ze wzrostem kąta wierzchołkowego zawiesia dopuszczalne obciążenie robocze maleje, bo rosną siły w cięgnach. Prawidłowo: „${correct}”.`,
    'Kąt zawiesia większy = DOR mniejsze. Osprzęt do rodzaju ładunku.');
  if(/drut splotki|rdzeń liny|splotka liny|zamocowania haka/.test(s))return R(
    `Budowa liny: druty tworzą splotki, splotki nawinięte wokół rdzenia tworzą linę. Hak mocuje się tak, aby obciążenie szło osiowo i zabezpieczenie przed odkręceniem było kompletne. Prawidłowo: „${correct}”.`,
    'Drut → splotka → rdzeń → lina. Hak mocowany osiowo i zabezpieczony.');
  // --- Roboty ziemne / BHP wspólne dla koparek, koparkoładowarek i ładowarek ---
  if(/przerwany przewód elektryczny|obszar jest pod napięciem/.test(s))return R(
    `Na gruncie pod napięciem występuje napięcie krokowe: odchodzi się powoli drobnymi krokami, utrzymując stopy blisko siebie i ciągły kontakt z podłożem. Bieg i duże kroki zwiększają różnicę potencjałów między stopami. Prawidłowo: „${correct}”.`,
    'Napięcie krokowe: drobne kroki, stopy razem.');
  if(/bagnistym|podmokłym/.test(s))return R(
    `Na terenie bagnistym lub podmokłym maszynę ustawia się na stabilnych, trwale połączonych podkładach, które rozkładają nacisk i zapobiegają zapadaniu oraz przewróceniu. Prawidłowo: „${correct}”.`,
    'Bagno: maszyna na połączonych podkładach.');
  if(/może być obsługiwana wyłącznie|podjąć pracę pod warunkiem|posiada uprawnienia|prawo jazdy właściwej kategorii/.test(s))return R(
    `Maszynę obsługuje wyłącznie osoba po szkoleniu, z pozytywnym wynikiem sprawdzianu i uprawnieniami na ten typ maszyny; na drodze publicznej dodatkowo z prawem jazdy właściwej kategorii. Prawidłowo: „${correct}”.`,
    'Obsługa maszyny = szkolenie + sprawdzian + uprawnienia na typ.');
  if(/zagrożenia dla życia.*awaria|obowiązek przerwać pracę|powstrzymać się od wykonywania pracy|powstrzymać od wykonywania pracy/.test(s))return R(
    `Przy bezpośrednim zagrożeniu życia, zdrowia, mienia lub środowiska pracownik wstrzymuje pracę i niezwłocznie zawiadamia przełożonego. Prawo powstrzymania się od pracy chroni pracownika, ale nie zwalnia z zawiadomienia. Prawidłowo: „${correct}”.`,
    'Bezpośrednie zagrożenie: stop pracy + zawiadom przełożonego.');
  if(/bezpośrednio odpowiedzialną za bezpieczną eksploatację|świadkiem wypadku/.test(s))return R(
    `Za bezpieczną eksploatację maszyny bezpośrednio odpowiada operator. Świadek wypadku ma obowiązek udzielić pomocy ofiarom, powiadomić przełożonego i w razie potrzeby służby ratunkowe. Prawidłowo: „${correct}”.`,
    'Operator odpowiada za maszynę; świadek wypadku pomaga i powiadamia.');
  if(/strefę niebezpieczną|strefa 0/.test(s))return R(
    `Strefa niebezpieczna to miejsce występowania zagrożeń dla zdrowia i życia; na budowie wyznacza się ją, ogradza i oznakowuje przeciw dostępowi osób postronnych. „Strefa 0” oznacza przestrzeń z atmosferą wybuchową. Prawidłowo: „${correct}”.`,
    'Strefa niebezpieczna: wyznacz, ogrodź, oznakuj. Strefa 0 = wybuchowa.');
  if(/pali się odzież/.test(s))return R(
    `Człowieka z palącą się odzieżą trzeba zatrzymać, położyć na podłożu i gasić (koc gaśniczy, tarzanie), bo bieg podsyca płomienie. Potem wezwać pomoc i zabezpieczyć oparzenia. Prawidłowo: „${correct}”.`,
    'Płonąca odzież: zatrzymaj, połóż, gaś. Nie pozwól biec.');
  if(/zapobiegać zagrożeniom|obowiązki pracownika w zakresie bhp|czynnikami fizycznymi|złego stanu technicznego maszyny/.test(s))return R(
    `Podstawowe obowiązki BHP to przestrzeganie przepisów, dbanie o stan maszyn i narzędzi oraz porządek; operator zapobiega zagrożeniom m.in. środkami ochrony indywidualnej. Rozlane smary, oleje i paliwa to czynniki fizyczne zagrożeń, a zły stan maszyny grozi urazami kończyn, tułowia i głowy. Prawidłowo: „${correct}”.`,
    'BHP: przepisy + stan maszyn + porządek + ŚOI.');
  if(/przerwach w jej pracy|przypadkowym uruchomieniem/.test(s))return R(
    `W czasie przerw maszynę roboczą zabezpiecza się przed przypadkowym uruchomieniem i ruchem osprzętu: wyłączony napęd, opuszczony osprzęt, hamulec postojowy. Prawidłowo: „${correct}”.`,
    'Przerwa: maszyna zabezpieczona przed przypadkowym ruchem.');
  if(/przedmioty trudne do identyfikacji|niewybuchu/.test(s))return R(
    `Przy przedmiotach trudnych do identyfikacji przerywa się roboty i zawiadamia nadzór; przy niewybuchu dodatkowo usuwa się ludzi ze strefy zagrożenia i powiadamia przełożonego oraz służby. Niczego nie dotyka się samodzielnie. Prawidłowo: „${correct}”.`,
    'Niewybuch/nieznany przedmiot: stop, ludzie z dala, powiadom.');
  if(/organizacji ruchu|pachołki|żółte sygnały|kierować ruchem|bezpieczeństwa ruchu drogowego|odzież o intensywnej widzialności klasy/.test(s))return R(
    `Roboty w pasie drogowym oznakowuje się według Projektu Tymczasowej Organizacji Ruchu: pachołki czerwone/pomarańczowe, po zmierzchu świetlne, pojazdy robocze z żółtymi sygnałami błyskowymi, urządzenia BRD w kolorach biały/czerwony/żółty/czarny, widoczne w dzień i w nocy. Ruchem kieruje osoba z zaświadczeniem kursu, a przy drogach 2-pasmowych i autostradach obowiązuje odzież klasy III. Prawidłowo: „${correct}”.`,
    'Pas drogowy: projekt organizacji ruchu, sygnały żółte, odzież III.');
  if(/podejście.*od strony wysięgnika|wyjście ewakuacyjne|pas bezpieczeństwa jest uszkodzony|hełmu ochronnego|drzwi kabiny/.test(s))return R(
    `Podejście od strony wysięgnika jest niebezpieczne, bo wysięgnik ogranicza pole widzenia operatora. Uszkodzony pas zgłasza się i nie zaczyna pracy do naprawy, hełm obowiązuje m.in. bez zamkniętej kabiny, a przy zablokowanych drzwiach używa się wyjścia ewakuacyjnego producenta. Prawidłowo: „${correct}”.`,
    'Wysięgnik zasłania widok; pas sprawny albo stop; hełm bez kabiny.');
  if(/miejsce wykonywania robót ziemnych|infrastruktury podziemnej|uzbrojenia terenu|robót przygotowawczych/.test(s))return R(
    `Roboty ziemne zaczyna się od wytyczenia i oznakowania miejsca, rozpoznania uzbrojenia podziemnego (skrzynki hydrantowe, zasuwy, włazy) i przekopów kontrolnych, żeby nie uszkodzić sieci. Roboty przygotowawcze to m.in. usunięcie przeszkód i drzew oraz wytyczenie budowli. Prawidłowo: „${correct}”.`,
    'Przed kopaniem: wytycz, oznakuj, sprawdź uzbrojenie przekopami.');
  if(/kategorii gruntu|kategorie|stopnia trudności ich odspajania/.test(s))return R(
    `Grunty dzieli się na 16 kategorii według trudności odspajania. Operator zna kategorię gruntu, bo od niej zależy bezpieczna odległość ustawienia maszyny i zasięg klina odłamu. Prawidłowo: „${correct}”.`,
    'Grunty: 16 kategorii. Kategoria → odległość i klin odłamu.');
  if(/wydajność maszyny/.test(s))return R(
    `Wydajność maszyny do robót ziemnych to efekt pracy w jednostce czasu, wyrażany w objętości lub masie na czas, np. m³/h albo t/h. Prawidłowo: „${correct}”.`,
    'Wydajność = efekt / czas, np. m³/h.');
  if(/długim wysięgnikiem|głowicom obrotowo-wychylnym/.test(s))return R(
    `Z długim wysięgnikiem stabilność zapewnia płynne sterowanie; gwałtowne ruchy powodują wibracje osprzętu i mogą uszkodzić maszynę. Metodę podsiębierną i przedsiębierną tą samą maszyną umożliwiają głowice obrotowo-wychylne. Prawidłowo: „${correct}”.`,
    'Długi wysięgnik: płynnie. Pod-/przedsiębierna: głowica obrotowo-wychylna.');
  if(/elementami łączącymi.*układu roboczego|nadwozia|maszyny podstawowej|mechanizm różnicowy|przeguby w układach napędowych|wewnętrzne koło|rozstaw osi|prześwit/.test(s))return R(
    `Układ roboczy łączą sworznie, nadwozie to górna część maszyny, a maszyna podstawowa to nadwozie z podwoziem bez osprzętu. Mechanizm różnicowy pozwala kołom jednej osi obracać się z różnymi prędkościami (wewnętrzne wolniej na zakręcie), przeguby przekazują moment między wałami o nachylonych osiach, rozstaw osi wpływa na stabilność, a prześwit na jazdę w trudnym terenie. Prawidłowo: „${correct}”.`,
    'Sworznie łączą, nadwozie na górze, różnicowy wyrównuje koła na zakręcie.');
  if(/fotel|pasażer|inne osoby|pas bezpieczeństwa|lampa błyskowa.*zielonego/.test(s))return R(
    `Fotel reguluje się do wagi operatora dla tłumienia drgań, ale nie podczas ruchu maszyny. Pasażer tylko na dodatkowym miejscu producenta. Pas bezpieczeństwa to najważniejszy element ochrony w kabinie, a zielona lampa błyskowa sygnalizuje m.in. jego poprawne zapięcie. Prawidłowo: „${correct}”.`,
    'Fotel do wagi, nie w ruchu. Pas najważniejszy; zielona lampa = pas zapięty.');
  if(/uszkodzenia ogumienia|docieranie maszyny|tryb skrętu|aws|kolumna obrotu|pas bezpieczeństwa należy wymienić/.test(s))return R(
    `Uszkodzenie ogumienia grożące zagrożeniem oznacza przerwanie pracy. Docieranie to uzyskiwanie optymalnych luzów i równomiernego zużycia części. Po drogach publicznych stosuje się skręt kół przednich, AWS daje małe promienie skrętu, kolumna obrotu koparki nie wymaga obsługi operatora, a pas wymienia się po kolizji lub przewróceniu. Prawidłowo: „${correct}”.`,
    'Ogumienie uszkodzone = stop. AWS = mały promień skrętu.');
  if(/pozycji transportowej|środku transportowym|postoju magazynowego|podczas transportu maszyny|obsługi magazynowej|przed magazynowaniem koła/.test(s))return R(
    `Po drogach publicznych maszyna jedzie w pozycji transportowej, za jej umiejscowienie i zabezpieczenie na środku transportowym odpowiada przewoźnik, a w narzędziu roboczym nie przewozi się przedmiotów. Magazynowanie to oczyszczenie z brudu i korozji, odciążenie kół przeciw odkształceniom opon i ochrona przed korozją. Prawidłowo: „${correct}”.`,
    'Transport: pozycja transportowa, odpowiada przewoźnik. Magazyn: czysto, odciążone koła.');
  if(/cykl rozładunku|łyżka ładowarki podczas transportu|pusta łyżka|dobór odpowiedniej łyżki|odśnieżarki wirnikowej|łyżka z|chwytaka|mechanizm prostowodowy|kabina operatora w nadwoziu|układów napędowych.*ładowarek/.test(s))return R(
    `Łyżkę przewozi się zamkniętą i nisko (ok. 30–50 cm, pusta w terenie ok. 0,5 m), a podnoszenie do rozładunku zaczyna się przy zbliżaniu do środka transportu lub hałdy. Dobór łyżki zależy od materiału i zadania, nie od prędkości maksymalnej; odśnieżarka wirnikowa wygrywa przy dużej ilości śniegu i dalekim odrzucie. Mechanizm prostowodowy utrzymuje pozycję łyżki przy podnoszeniu. Prawidłowo: „${correct}”.`,
    'Łyżka nisko i zamknięta; dobór do materiału, nie do prędkości.');
  if(/pracy w wodzie|oczyszczenia.*przeguby/.test(s))return R(
    `Po pracy w wodzie przeguby i elementy mające kontakt z wodą czyści się i smaruje, żeby woda i zanieczyszczenia nie przyspieszyły korozji i zużycia. Prawidłowo: „${correct}”.`,
    'Po wodzie: oczyść i przesmaruj przeguby.');
  if(/nad włączoną linią energetyczną|bezpieczną odległość.*linii|odległość.*linii wysokiego napięcia/.test(s))return R(
    `Ładunków nie przenosi się nad włączoną linią energetyczną, a bezpieczną odległość poziomą wyznacza się między najbliższym skrajnym przewodem pod napięciem a najbliższym elementem żurawia lub ładunku. Łuk elektryczny może przeskoczyć bez dotknięcia przewodu. Prawidłowo: „${correct}”.`,
    'Linia energetyczna: nie nad nią; odległość od skrajnego przewodu.');
  if(/masa ładunku|masa \d+|składającego się z \d+ opakowań/.test(s))return R(
    `Masa całkowita to liczba opakowań pomnożona przez masę jednego opakowania. Dla danych z pytania: „${correct}”. Do masy ładunku dolicza się masę zawiesia przy sprawdzaniu udźwigu.`,
    `Opakowania × masa sztuki = ${correct}.`);
  if(/zaświadczeń kwalifikacyjnych do obsługi nie wymaga się|napęd ręczny/.test(s))return R(
    `Zaświadczeń kwalifikacyjnych nie wymaga się tylko, gdy wszystkie mechanizmy urządzenia mają napęd ręczny — nie ma wtedy napędu mechanicznego, którego obsługa wymaga kwalifikacji. Prawidłowo: „${correct}”.`,
    'Wyjątek: wszystkie mechanizmy o napędzie ręcznym.');
  if(/zmiana parametrów technicznych|modernizacja/.test(s))return R(
    `Zmiana parametrów technicznych lub konstrukcji urządzenia to modernizacja: zmienia charakterystykę bezpieczeństwa, więc wymaga uprawnionego zakładu, dokumentacji i decyzji dozoru. Prawidłowo: „${correct}”.`,
    'Zmiana parametrów/konstrukcji = modernizacja.');
  if(/elektronicznym wyświetlaczem|wskazania ogranicznika/.test(s))return R(
    `Rysunek skali 0–120% na wyświetlaczu żurawia to wskazanie ogranicznika obciążenia: pokazuje, jaki procent dopuszczalnego momentu obciążenia jest wykorzystany. Prawidłowo: „${correct}”.`,
    'Skala procentowa na wyświetlaczu = ogranicznik obciążenia.');
  if(/wysięg żurawia wieżowego to|rysunku żurawia wynika|w oparciu o poniższy rysunek/.test(s))return R(
    `Wymiary żurawia odczytujesz z rysunku względem osi obrotu: wysięg to pozioma odległość osi obrotu do osi haka, przeciwwysięgnik mierzy się od osi obrotu w przeciwną stronę. Dla rysunku z pytania prawidłowe jest: „${correct}”.`,
    'Rysunek żurawia: wszystko mierz od osi obrotu.');
  if(/kontrolę wzrokową|kontrolą wzrokową/.test(s))return R(
    `Kontrolę wzrokową cięgien nośnych i urządzeń chwytających obsługujący przeprowadza przed każdym rozpoczęciem pracy — uszkodzenie wykryte po podniesieniu ładunku jest już za późne. Prawidłowo: „${correct}”.`,
    'Kontrola cięgien: przed każdym rozpoczęciem pracy.');
  if(/operatorowi zabrania się/.test(s))return R(
    `Operatorowi zabrania się m.in. sprawdzania łączników krańcowych z obciążeniem: próba zabezpieczeń odbywa się bez ładunku, żeby zadziałanie ogranicznika nie stworzyło zagrożenia. Prawidłowo: „${correct}”.`,
    'Krańcowe sprawdzaj bez obciążenia — z obciążeniem zabronione.');
  if(/opis poniższego rysunku|tabeli wynika|kącie β|kątem β|kąta β/.test(s))return R(
    `Im większy kąt β (rozwarcia cięgien zawiesia), tym większa siła w każdym cięgnie przy tej samej masie ładunku, więc dopuszczalna masa maleje — przy 65° podnoszenie jest już niedozwolone. Dla kąta z pytania: „${correct}”.`,
    'Rysunek/tabela: odczyt dla dokładnie podanego wariantu.');
  if(/przepisy bhp nakazują|przerw w jej pracy/.test(s))return R(
    `W czasie przerw maszynę roboczą zabezpiecza się przed przypadkowym uruchomieniem przez osoby postronne: wyłączony napęd, opuszczony osprzęt, hamulec postojowy. Prawidłowo: „${correct}”.`,
    'Przerwa: maszyna zabezpieczona przed przypadkowym uruchomieniem.');
  if(/oznakowania robót.*pod ruchem|wygrodzania robót|optycznego wygradzania|powinien wysyłać/.test(s))return R(
    `Oznakowanie robót „pod ruchem” określa Projekt Tymczasowej Organizacji Ruchu. Do optycznego wygradzania służą pachołki czerwone lub pomarańczowe, po zmierzchu z białymi odblaskami, a pojazd roboczy wysyła żółte sygnały błyskowe. Prawidłowo: „${correct}”.`,
    'Roboty pod ruchem: projekt organizacji, pachołki, żółte błyski.');
  if(/wchodzić i wychodzić|trzy punkty kontaktu/.test(s))return R(
    `Na maszynę wchodzi się i schodzi twarzą do maszyny, zachowując trzy punkty kontaktu (dwie ręce i noga albo dwie nogi i ręka). Nie skacze się z maszyny. Prawidłowo: „${correct}”.`,
    'Wchodzenie: twarzą do maszyny, trzy punkty kontaktu.');
  if(/kategorię gruntu|kategorii gruntu/.test(s))return R(
    `Kategorię gruntu operator zna po to, aby obliczyć bezpieczną odległość ustawienia maszyny i zasięg klina odłamu — słabszy grunt to większa strefa zagrożenia przy wykopie. Prawidłowo: „${correct}”.`,
    'Kategoria gruntu → odległość maszyny i klin odłamu.');
  if(/metodą podsiębierną i przedsiębierną/.test(s))return R(
    `Pracę metodą podsiębierną i przedsiębierną tą samą maszyną umożliwiają głowice obrotowo-wychylne, które zmieniają ustawienie osprzętu bez przebudowy układu roboczego. Prawidłowo: „${correct}”.`,
    'Pod-/przedsiębierna: głowica obrotowo-wychylna.');
  if(/najważniejszym elementem wyposażenia kabiny/.test(s))return R(
    `Najważniejszym elementem bezpieczeństwa w kabinie jest pas bezpieczeństwa: przy przewróceniu maszyny utrzymuje operatora w strefie chronionej przez ROPS. Prawidłowo: „${correct}”.`,
    'Kabina: pas bezpieczeństwa najważniejszy.');
  if(/przejazd maszyną po drogach publicznych|jazdy maszyną.*drodze publicznej/.test(s))return R(
    `Po drogach publicznych maszyna porusza się w pozycji transportowej, a operator musi mieć prawo jazdy właściwej kategorii, uprawnienia na maszynę i ubezpieczenie OC. Prawidłowo: „${correct}”.`,
    'Droga publiczna: pozycja transportowa + prawo jazdy + uprawnienia + OC.');
  if(/mechanizmem różnicowym w czasie pokonywania zakrętów/.test(s))return R(
    `Na zakręcie koło wewnętrzne pokonuje krótszą drogę, więc obraca się wolniej niż zewnętrzne — mechanizm różnicowy pozwala na tę różnicę prędkości bez szarpania i zużycia opon. Prawidłowo: „${correct}”.`,
    'Zakręt: koło wewnętrzne wolniej niż zewnętrzne.');
  if(/łyżka wysokowysypowa/.test(s))return R(
    `Łyżka wysokowysypowa podnosi punkt wysypu, więc sprawdza się przy załadunku materiałów na środki transportu o wysokich burtach. Prawidłowo: „${correct}”.`,
    'Wysokowysypowa = wysokie burty środka transportu.');
  return null;
}


// 7.9.2: odpowiedź złożona wyjaśniana merytorycznie, nie szablonem.
// Najpierw temat pytania (np. zmiana wysięgu), potem każdy składnik kompletu
// i nazwany powód odrzucenia wariantów spoza kompletu.
function compoundExplanation(q,correct,compound){
  const stem=clean(q.q).replace(/[?:.]+$/,''),all=`${stem} ${correct}`.toLowerCase();
  const correctIndex=Number(q.correct);
  const partIdx=compound.kind==='all'
    ? (q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex)
    : compound.letters;
  const parts=partIdx.map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
  const outside=(q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex&&!partIdx.includes(i));
  const outsideText=outside.length
    ? ` Poza kompletem zostaje ${outside.map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ')} — ten wariant nie należy do wymaganego zestawu, więc sam albo w innym połączeniu byłby błędny.`
    : ' Nie ma tu wariantu spoza kompletu: każda odpowiedź cząstkowa jest częścią wymaganego zestawu, więc wybranie tylko jednej byłoby odpowiedzią niepełną.';
  let topic='',memory='';
  if(/zmian[ayę] wysięgu|zmiany wysięgu/.test(all)){
    topic='Wysięg to pozioma odległość od osi obrotu żurawia do pionowej osi haka. Zmieniają go dwa rozwiązania zależne od konstrukcji żurawia: przy wysięgniku poziomym wózek wodzaka jeździ po wysięgniku i przesuwa hak bliżej lub dalej od wieży, a przy wysięgniku wychylnym podniesienie wysięgnika skraca wysięg, opuszczenie go wydłuża. Jazda żurawia przesuwa cały żuraw, więc zmienia jego położenie względem ładunku, ale nie zmienia wysięgu mierzonego od osi obrotu.';
    memory='Wysięg zmienia wodzak na wysięgniku poziomym albo kąt wysięgnika wychylnego. Jazda żurawia zmienia położenie, nie wysięg.';
  } else {
    const sp=specificExplanation(q,partIdx.map(i=>exStrip(answerText(q,i))).join('; '));
    if(sp){topic=sp.why;memory=sp.memory;}
    else {
      // Tematyczne uzasadnienie kompletu według treści pytania (7.9.2).
      const themes=[
        [/łącznik|wyłącznik krańcow|ogranicznik ruch/, 'Łączniki krańcowe i ograniczniki ruchów zatrzymują mechanizm przed końcem zakresu ruchu, zanim dojdzie do uderzenia, zerwania liny albo uszkodzenia konstrukcji. Każdy wymieniony mechanizm ma własny zakres, więc komplet obejmuje wszystkie miejsca, w których taki stop jest wymagany.'],
        [/ogranicznik (obciążenia|momentu)/, 'Ogranicznik obciążenia/momentu pilnuje granicy z wykresu udźwigu: chroni konstrukcję przed przeciążeniem, żuraw przed utratą stateczności i odcina ruchy, które pogłębiałyby niebezpieczny moment.'],
        [/lin[ayę]|splotk|rdzeni/, 'Lina nośna przenosi całe obciążenie haka, więc uszkodzenie splotki, rdzenia albo kształtu liny oznacza utratę nośności i ryzyko zerwania. Taki stan kwalifikuje linę do wymiany, a nie do dalszej pracy „ostrożnie”.'],
        [/badani|dozór|dozorowi|decyzj/, 'Dozór techniczny działa jako zestaw: urządzenie objęte przepisami, badania właściwego rodzaju i ważna decyzja zezwalająca na eksploatację. Brak jednego elementu oznacza, że legalna eksploatacja nie jest domknięta.'],
        [/zakończeniu pracy|po zakończeniu/, 'Po zakończeniu pracy żuraw zostawia się w stanie bezpiecznym dla wiatru i osób postronnych: hak wysoko i przy małym wysięgu, hamulec obrotu zluzowany do ustawienia z wiatrem oraz kabina zabezpieczona.'],
        [/atmosferyczn|wiatr|burz|wyładowani|oblodzeni|widocznoś/, 'Warunki atmosferyczne zmieniają obciążenie wiatrem, widoczność i przyczepność ładunku. Po przekroczeniu granicy z instrukcji operator przerywa pracę i zabezpiecza żuraw, zamiast kończyć „jeszcze jeden kurs”.'],
        [/zabronion|nie wolno|przenoszeni.*nad|nad osobami|nad ludźmi/, 'Zakaz chroni ludzi i konstrukcję przed sytuacją bez marginesu błędu: ładunek nad ludźmi, nieznana masa albo praca bez ważnej decyzji nie stają się bezpieczne przez ostrożność operatora.'],
        [/dokument|instrukcj|dziennik|protokół/, 'Dokumentacja żurawia rozdziela role: decyzja UDT zezwala na eksploatację, instrukcja określa granice i obsługę konkretnego modelu, a dziennik/protokół potwierdza stan i wykonane czynności.'],
        [/obowiąz|obsługując|operator ma|operator powinien/, 'Obowiązki operatora łączą się w jeden warunek bezpiecznej pracy: sprawny żuraw, ważne uprawnienia i decyzja, znajomość instrukcji oraz odmowa pracy, gdy którykolwiek warunek nie jest spełniony.'],
        [/hakow|sygnalist|komunikat|sygnał/, 'Współpraca operator–hakowy/sygnalista działa tylko przy jednoznacznej komunikacji: krótkie, rozpoznawalne sygnały, wspólny język i natychmiastowa reakcja na STOP. Utrata komunikacji oznacza przerwanie pracy.'],
        [/balast|posadowien|podłoż|statecznoś/, 'Stateczność żurawia zależy od posadowienia, podłoża i balastu zgodnego z protokołem pomontażowym. Zmiana jednego elementu zmienia moment ustalający, więc komplet trzeba sprawdzać razem.'],
        [/udźwig|wysięg/, 'Udźwig nie jest jedną liczbą żurawia: zmienia się z wysięgiem, konfiguracją wysięgnika, olinowaniem i kątem wysięgnika. Dlatego wykres udźwigu czyta się dla konkretnej konfiguracji.'],
        [/egzamin|kwalifikacj|zaświadczeni/, 'Kwalifikacje operatora wymagają łącznie formalnego wniosku, pełnoletności, braku przeciwwskazań zdrowotnych i ważnego zaświadczenia dla danej kategorii urządzenia.'],
        [/pomiar|elektryczn|uziemien|izolacji/, 'Pomiary elektryczne sprawdzają różne drogi zagrożenia porażeniem: izolację, ochronę przeciwporażeniową i uziemienie. Jeden dobry pomiar nie zastępuje pozostałych.'],
        [/urządzenia techniczne objęte|jednostką dozoru/, 'Dozór techniczny obejmuje wymienione w rozporządzeniu grupy urządzeń, a wykonują go właściwe jednostki dozoru. Komplet jest listą z przepisów, nie wyborem jednego przykładu.'],
        [/żuraw wieżowy to żuraw/, 'Żuraw wieżowy występuje w różnych konstrukcjach: górnoobrotowy, dolnoobrotowy i wodzakowy. Nazwa „wieżowy” nie oznacza jednej budowy, dlatego poprawny jest komplet typów.'],
        [/ograniczników ruchów roboczych/, 'Sprawdzenie ograniczników ruchów roboczych obejmuje współdziałanie z krzywkami/zderzakami, próbę działania bez obciążenia i potwierdzenie, że załączenie faktycznie wyłącza ruch. Samo oglądanie elementu nie dowodzi działania.'],
        [/sterowanie żurawi|dźwignie sterujące|blokady dźwigni/, 'Sterowanie ma chronić przed niezamierzonym ruchem: dźwignie wracają do położenia neutralnego, czuwak/blokada wymaga świadomego odblokowania, a sterowanie może odbywać się z kabiny, platformy albo bezprzewodowo zależnie od wyposażenia.'],
        [/stref niebezpiecznych|zakazem pracy żurawiem/, 'Strefa niebezpieczna obejmuje miejsca, nad którymi nie wolno prowadzić ładunku ani wysięgnika, bo upadek ładunku lub elementu zagroziłby ludziom i mieniu. Kontenery, kabiny i drogi publiczne nie są „wolną przestrzenią” pod żurawiem.'],
        [/zaniku napięcia|zawieszony ładunek/, 'Po zaniku napięcia zawieszony ładunek nadal jest zagrożeniem: nie wolno zostawiać go bez nadzoru, trzeba odciąć strefę niebezpieczną i upewnić się, że hamulec utrzymuje go bezpiecznie do przywrócenia zasilania.'],
        [/stanu technicznego konstrukcji|stanu technicznego wieży|oceny stanu technicznego/, 'Ocena stanu technicznego konstrukcji obejmuje połączenia rozłączne i nierozłączne oraz odkształcenia i uszkodzenia mechaniczne. Pęknięcie, luz śrub albo deformacja zmieniają nośność całej konstrukcji.'],
        [/minimalna odległość|odległość od najdalej/, 'Minimalne odległości od linii i trakcji chronią przed porażeniem i kolizją wysięgnika/ładunku. Obowiązuje odległość dla konkretnego napięcia i rodzaju sieci, mierzona od najdalej wysuniętego punktu żurawia lub ładunku.'],
        [/masę.*ładunku|masa ładunku/, 'Masę ładunku ustala się przed podniesieniem z dokumentacji, zawieszki albo obliczenia z objętości i ciężaru właściwego. Podnoszenie ładunku o nieznanej masie jest zabronione, bo nie da się porównać go z wykresem udźwigu.']
      ];
      const hit=themes.find(([rx])=>rx.test(`${all} ${parts}`.toLowerCase()));
      if(hit){topic=hit[1];memory=`${stem} → komplet: ${parts}.`;}
    }
  }
  if(!topic){
    topic=`W pytaniu „${stem}” poprawny zestaw tworzą łącznie: ${parts}. Znaczenie kompletu jest takie, że warunek z treści jest spełniony dopiero przez wszystkie składniki razem; wybranie jednego zostawia pominięty element zestawu i dlatego jest odpowiedzią niepełną.`;
    memory=`${stem} → komplet: ${parts}.`;
  } else if(!topic.includes(parts)){
    topic=`${topic} Dlatego poprawny jest komplet: ${parts} — każdy składnik opisuje inny, konieczny element tego samego warunku z pytania „${stem}”.`;
  }
  return {why:topic+outsideText,memory};
}

function teachingExplanation(q){
  const correctIndex=Number(q.correct),correct=exStrip(answerText(q,correctIndex));
  const stem=clean(q.q).replace(/[?:.]+$/,''),all=`${stem} ${correct}`.toLowerCase();
  const compound=exCompound(correct);
  // Kolejność dziedzin: najpierw konkret (udźwig/wykres/sterowanie), potem ogólne.
  const domain=
    /mechanizm (obrotu|jazdy|podnoszenia|wodzenia|zmiany|opuszczania)|wodzak|zerwan\w* liny|zmian[ayę] wysięgu|zmiany wysięgu|kinematyk/.test(clean(q.q).toLowerCase())?'mechanisms':
    /udźwig|wykres|diagram|ogranicznik obciążenia|moment (ustal|wywrac)|stateczno/.test(all)?'load':
    /dźwigni sterując|sterowani|samopowrotnoś|grupa natężenia pracy|\bgnp\b/.test(all)?'mechanics':
    learningDomain(q);
  const label=domain==='mechanisms'?['⚙️','Mechanizmy żurawia']:(DOMAIN_LABELS[domain]||DOMAIN_LABELS.definition);
  let why='',memory='';

  if(compound&&(compound.kind==='all'||compound.kind==='letters')){
    const ce=compoundExplanation(q,correct,compound);why=ce.why;memory=ce.memory;
  } else if(/zmian[ayę] wysięgu|zmiany wysięgu/.test(all)){
    why='Wysięg to pozioma odległość od osi obrotu żurawia do pionowej osi haka, czyli promień, na którym pracuje hak. Zmienia go tylko ruch zmieniający ten promień: zmiana kąta położenia wysięgnika (podniesienie wysięgnika skraca wysięg, opuszczenie go wydłuża), a przy wysięgniku poziomym — jazda wodzaka po wysięgniku. Obrót zmienia kierunek, jazda położenie całego żurawia, a podnoszenie haka tylko wysokość ładunku — żaden z tych ruchów nie zmienia wysięgu.';
    memory='Wysięg = promień haka. Zmienia go kąt wysięgnika albo wodzak, nie obrót, jazda ani hak.';
  } else if(/^wysięg to/.test(stem.toLowerCase())){
    why='Wysięg to pozioma odległość od osi obrotu żurawia do środka ciężkości podnoszonego obciążenia (pionowej osi haka). Nie jest to długość wysięgnika — ta jest mierzona wzdłuż wysięgnika — ani wysokość haka nad posadowieniem, bo ta jest odległością pionową.';
    memory='Wysięg = poziomy promień do ładunku. Długość wysięgnika i wysokość haka to inne wymiary.';
  } else if(/kleszcz/.test(all)){
    why='Kleszcze wiatrowe kotwiczą żuraw wieżowy do torowiska, po którym jeździ. Obsługujący używa ich po zakończonej pracy i podczas wiatru przekraczającego wartości dopuszczone w dokumentacji technicznej — nie zawiesza się ich na haku ani nie są narzędziem tylko montera czy konserwatora.';
    memory='Kleszcze wiatrowe = kotwiczenie żurawia do toru po pracy i przy silnym wietrze.';
  } else if(/eksploatacja żurawia jest zabroniona|brak decyzji|bez decyzji/.test(all)){
    why='Bez ważnej decyzji zezwalającej na eksploatację żurawia nie wolno eksploatować — ani do daty z dziennika konserwacji, ani do czasu badania. Decyzję wydaje organ dozoru technicznego i to ona jest warunkiem legalnej pracy.';
    memory='Brak decyzji UDT = zakaz eksploatacji. Dziennik konserwacji decyzji nie zastępuje.';
  } else if(/obsług[aię] codzienn/.test(all)&&/usterk|pęknię|niesprawn|stwierdził/.test(all)){
    why=`Obsługa codzienna ma wykryć usterkę przed pracą, a wykryta niesprawność oznacza stop: żuraw uznaje się za niesprawny i zaprzestaje pracy. Samo zgłoszenie konserwatorowi lub kierownikowi nie pozwala dalej pracować. Prawidłowo: „${correct}”.`;
    memory='Usterka na obsłudze codziennej = stop pracy, nie „zgłoś i jedź dalej”.';
  } else if(/posadowienie żurawia musi być wykonane/.test(all)){
    why='Posadowienie żurawia wykonuje się zgodnie z wymaganiami instrukcji eksploatacji producenta — to ona określa fundament, torowisko, kotwienie i warunki podłoża dla danej konfiguracji. Prawidłowo: „'+correct+'”.';
    memory='Posadowienie = instrukcja eksploatacji producenta.';
  } else if(/kojarzenie ruchów obrotu i jazdy/.test(all)){
    why='Jednoczesny obrót i jazda całego żurawia po torowisku są niedopuszczalne: łączą siły dynamiczne obrotu z ruchem po torze, obciążają konstrukcję i torowisko oraz odbierają kontrolę nad ładunkiem. Prawidłowo: „'+correct+'”.';
    memory='Obrót + jazda po torowisku = niedopuszczalne.';
  } else if(/wchodzenia i schodzenia z maszyny zabronione/.test(all)){
    why='Przy wchodzeniu i schodzeniu z maszyny nie wolno używać dźwigni sterującej jako wsparcia: pociągnięcie dźwigni może uruchomić ruch roboczy. Trzymaj się uchwytów i stopni, zachowując trzy punkty kontaktu. Prawidłowo: „'+correct+'”.';
    memory='Wchodzenie: uchwyty i stopnie, nigdy dźwignia sterująca.';
  } else if(/samopowrotnoś/.test(all)){
    why='Samopowrotność dźwigni sterujących oznacza, że po puszczeniu dźwignia sama wraca do położenia zerowego (neutralnego), więc ruch roboczy ustaje. Nie wraca do ostatniego zasterowanego położenia ani do położenia najmniejszej prędkości.';
    memory='Puść dźwignię → sama wraca do zera → ruch ustaje.';
  } else if(/mechanizm obrotu/.test(all)&&/obrót|obraca/.test(stem.toLowerCase())){
    why='Mechanizm obrotu obraca nadwozie żurawia z wysięgnikiem wokół osi obrotu — zmienia kierunek, w którym pracuje hak, ale nie zmienia wysięgu ani wysokości ładunku.';
    memory='Obrót = kierunek. Wysięg i wysokość zostają bez zmian.';
  } else if(/grupa natężenia pracy|\bgnp\b/.test(all)){
    why='Grupa natężenia pracy (GNP) jest miarą intensywności eksploatacji żurawia i określa się ją przez klasę wykorzystania oraz klasę obciążenia — nie przez sam stosunek czasu pracy do postoju ani procent cykli z obciążeniem.';
    memory='GNP = klasa wykorzystania + klasa obciążenia.';
  } else if(/zaświadczeni/.test(all)&&/dowodem tożsamości/.test(all)){
    why='Zaświadczenie kwalifikacyjne jest ważne razem z dowodem tożsamości osoby, której dotyczy — samo zaświadczenie bez dokumentu ze zdjęciem nie potwierdza, kto je okazuje. Nie jest też bezterminowe: ma okres ważności.';
    memory='Zaświadczenie + dowód tożsamości = ważne. Bez dowodu nie działa.';
  } else if(/podlegają|podlegających dozorowi/.test(all)&&domain==='dozor'){
    why=`Rozporządzenie w sprawie rodzajów urządzeń technicznych podlegających dozorowi technicznemu wymienia konkretne grupy urządzeń. W tym pytaniu do tych grup należą: „${correct}”. Pozostałe warianty wymieniają urządzenia spoza tego wykazu albo niepełny zestaw.`;
    memory=`Pod dozorem z rozporządzenia: ${correct}.`;
  } else if(/badani[ea] okresow/.test(all)&&/wykonywane przez|przez kogo/.test(stem.toLowerCase())){
    why='Badania okresowe wykonuje inspektor organu właściwej jednostki dozoru technicznego. Konserwator robi konserwację i przeglądy konserwacyjne, operator obsługuje żuraw, a serwis naprawia — żaden z nich nie zastępuje inspektora przy badaniu okresowym.';
    memory='Badanie okresowe = inspektor UDT. Konserwator ≠ inspektor.';
  } else if(/odległoś.{0,40}osi obrotu.{0,50}osi haka/.test(all)){
    why='Wysięg to pozioma odległość od osi obrotu żurawia do pionowej osi haka. Nie jest to długość wysięgnika ani wysokość podnoszenia.';
    memory='Oś obrotu → pionowa oś haka = wysięg.';
  } else if(/badani[ea] okresow/.test(all)&&/pełn/.test(correct.toLowerCase())){
    why='Badania okresowe są elementem dozoru pełnego: urządzenie jest cyklicznie badane przez inspektora właściwej jednostki dozoru technicznego. Przy dozorze ograniczonym takich badań okresowych się nie wykonuje.';
    memory='Badania okresowe → dozór pełny → inspektor UDT.';
  } else if(/badani[ea] odbiorcz/.test(all)){
    why=`Badanie odbiorcze wykonuje się przed wydaniem pierwszej decyzji zezwalającej na eksploatację — zanim urządzenie ruszy do pracy. Dlatego właściwa odpowiedź to „${correct}”.`;
    memory='Odbiorcze = przed pierwszą decyzją zezwalającą na eksploatację.';
  } else if(/doraźn/.test(all)){
    why=`Badanie doraźne wiąże się ze szczególnym zdarzeniem lub zmianą w urządzeniu (np. wymianą cięgien nośnych, naprawą, zmianą wersji montażowej), a nie ze zwykłym terminem. W tym pytaniu takim przypadkiem jest: „${correct}”.`;
    memory=`Doraźne = po zdarzeniu lub istotnej zmianie; tutaj: ${correct}.`;
  } else if(/oględziny|obsług[aię] codzienn|przed rozpoczęciem pracy/.test(all)){
    why=`Oględziny stanu technicznego wykonuje obsługujący zawsze przed rozpoczęciem pracy — to obsługa codzienna, nie przegląd co tydzień ani konserwacja. Prawidłowo: „${correct}”.`;
    memory='Oględziny operatora = przed każdą pracą, nie raz na jakiś czas.';
  } else if(/decyzj.{0,35}(wydaje|zezwalając)/.test(all)){
    why=`Decyzję administracyjną zezwalającą na eksploatację wydaje właściwy organ dozoru technicznego, nie operator, konserwator ani serwis. Poprawnie: „${correct}”.`;
    memory='Konserwator przegląda; organ dozoru wydaje decyzję.';
  } else if(/zaświadczeni/.test(all)&&/przedłuż/.test(all)){
    why=`Przedłużenie zaświadczenia kwalifikacyjnego wymaga spełnienia warunków z rozporządzenia (m.in. wniosku w terminie i wykonywania czynności w okresie ważności). W tym pytaniu prawidłowe jest: „${correct}”.`;
    memory='Przedłużenie zaświadczenia: wniosek w terminie + praktyka w okresie ważności.';
  } else if(/dziennik konserwacji/.test(all)){
    why=`Dziennik konserwacji to dokument urządzenia: wpisuje się do niego konserwację, przeglądy i usterki, a wpisy potwierdzają osoby uprawnione. W tym pytaniu: „${correct}”.`;
    memory='Dziennik konserwacji = historia konserwacji i usterek urządzenia.';
  } else if(/kotw.{0,20}tracon/.test(all)){
    why='Kotwy tracone są osadzane w fundamencie i pozostają w nim po demontażu żurawia. Stosuje się je więc przy stacjonarnym posadowieniu żurawia.';
    memory='Kotwa tracona zostaje w fundamencie → montaż stacjonarny.';
  } else if(/balast|przeciwwag/.test(all)){
    why=`Balast i przeciwwaga równoważą moment wywracający żuraw — ich dobór zależy od konfiguracji i wysięgnika, nie od widzimisię operatora. Dla warunku z pytania prawidłowe jest: „${correct}”.`;
    memory=`Balast/przeciwwaga → stateczność; tutaj: ${correct}.`;
  } else if(/ogranicznik obciążenia/.test(all)){
    why=`Ogranicznik obciążenia wyłącza ruchy niebezpieczne, gdy moment obciążenia osiągnie granicę z wykresu udźwigu dla danej konfiguracji i wysięgu. W tym pytaniu wynik to: „${correct}”.`;
    memory=`Konfiguracja + wysięg → granica z wykresu → ${correct}.`;
  } else if(domain==='load'){
    const nums=(stem.match(/\d+(?:[.,]\d+)?\s*(?:kg|t|m|%)/g)||[]).join(', ');
    const trav=/trawers/i.test(stem)
      ? ' Przy trawersie najpierw ograniczasz wynik jej dopuszczalnym obciążeniem roboczym, a potem odejmujesz masę samej trawersy — hak niesie trawersę razem z ładunkiem.'
      : '';
    why=`Udźwig zależy od konfiguracji żurawia (długość wysięgnika, balast) i wysięgu, więc nie zgaduj z jednej liczby: w pytaniu „${stem}”${nums?` dane to ${nums};`:''} najpierw znajdź w wykresie/tabeli wiersz dla tej konfiguracji i wysięgu, odczytaj udźwig, a dopiero potem porównaj go z obciążeniem.${trav} Po tym odczycie i porównaniu prawidłowy wynik to: „${correct}”. Pozostałe warianty biorą udźwig z innego wysięgu/konfiguracji albo pomijają ograniczenie osprzętu.`;
    memory=`${stem} → konfiguracja + wysięg → odczyt z wykresu → ${correct}.`;
  } else if(/nazywamy|co to jest|oznacza|definicj/.test(stem.toLowerCase())){
    const wrong=(q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex).map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
    why=`Treść pytania „${stem}” opisuje dokładnie: „${correct}”. To jest definicja, którą trzeba skojarzyć z pojęciem z pytania. Odrzuć: ${wrong} — te warianty nazywają inne pojęcia, elementy albo czynności, więc nie pasują do opisu w treści.`;
    memory=`${stem} → ${correct}.`;
  } else if(specificExplanation(q,correct)){
    const sp=specificExplanation(q,correct);why=sp.why;memory=sp.memory;
  } else {
    // Zachowaj wcześniejsze, sprawdzone reguły dziedzinowe z warstwy 7.1.0,
    // ale bez powtarzania samego pytania w „Zapamiętaj”.
    const prev=teachingExplanationBase(q);
    why=prev.why;memory=prev.memory;
    if(memory.includes(stem))memory=`${label[1]}: ${correct}.`;
    if(/^Pytanie brzmi/.test(why)){
      const wrong=(q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex).map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
      why=`Warunek z pytania „${stem}” spełnia: „${correct}”. Odrzuć: ${wrong} — każdy z tych wariantów zmienia kluczowy element warunku: osobę, termin, zakres albo wymaganą czynność, więc nie pasuje do treści pytania.`;
    }
  }
  // 7.9.2: każde wyjaśnienie ma nazywać odrzucone warianty tego pytania.
  // Reguła dziedzinowa bez tego była szablonem; z nazwami wariantów uczeń
  // widzi, dlaczego poprawna odpowiedź wygrywa z konkretnymi alternatywami.
  const wrongIdx=(q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex&&!(compound&&compound.kind==='letters'&&compound.letters.includes(i)));
  const mentionsWrong=wrongIdx.some(i=>why.includes(exStrip(answerText(q,i))));
  if(wrongIdx.length&&!mentionsWrong){
    why=`${why} Pozostałe warianty odrzuć: ${wrongIdx.map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ')} — nie spełniają warunku z pytania „${stem}”, w przeciwieństwie do „${correct}”.`;
  }
  if(memory&&!memory.includes(correct)&&memory.length<90)memory=`${memory} Tutaj: ${correct}.`;
  return {domain,label,correct,correctIndex,why,memory,compound};
}
// Reguły dziedzinowe 7.1.0 zachowano jako teachingExplanationBase().

function answerReason(q,index,data){
  const answer=exStrip(answerText(q,index));
  const correct=data.correct,correctIndex=data.correctIndex;
  if(index===correctIndex)return `to właściwa odpowiedź — ${data.why.charAt(0).toLowerCase()}${data.why.slice(1)}`;

  const stem=clean(q.q),stemLow=exNorm(stem);
  const aLow=exNorm(answer),cLow=exNorm(correct);
  const compoundCorrect=data.compound||exCompound(correct);
  const compoundAnswer=exCompound(answer);

  // 1) Poprawna jest odpowiedź złożona: składniki są prawdziwe, lecz niepełne.
  if(compoundCorrect&&(compoundCorrect.kind==='all'||compoundCorrect.kind==='letters')){
    const parts=compoundCorrect.kind==='all'
      ? (q.a||[]).map((_,i)=>i).filter(i=>i!==correctIndex)
      : compoundCorrect.letters;
    if(parts.includes(index)){
      const missing=parts.filter(i=>i!==index).map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
      return `to prawda, ale tylko część odpowiedzi — brakuje jeszcze: ${missing}. Sam ten wariant nie spełnia całego pytania.`;
    }
    return `nie należy do poprawnego kompletu (${parts.map(i=>letter(i)).join(', ')}), więc jako samodzielna odpowiedź jest nieprawidłowa.`;
  }
  // 2) Błędna odpowiedź złożona.
  if(compoundAnswer){
    if(compoundAnswer.kind==='all')
      return `odpada: tylko ${letter(correctIndex)} „${correct}” spełnia warunek pytania, pozostałe warianty nie są prawdziwe, więc „wszystkie” nie może być poprawne.`;
    if(compoundAnswer.kind==='none')
      return `odpada, ponieważ ${letter(correctIndex)} „${correct}” jest odpowiedzią prawidłową.`;
    const letters=compoundAnswer.letters;
    if(letters.includes(correctIndex)){
      const extra=letters.filter(i=>i!==correctIndex).map(i=>`${letter(i)} „${exStrip(answerText(q,i))}”`).join(', ');
      return `dokłada do poprawnej ${letter(correctIndex)} nieprawidłowy składnik: ${extra}. Zestaw z błędnym elementem odpada w całości.`;
    }
    return `pomija poprawną ${letter(correctIndex)} „${correct}”, a wskazane warianty (${letters.map(i=>letter(i)).join(', ')}) nie spełniają warunku pytania.`;
  }
  // 3) Liczby: kierunek błędu i jednostka.
  const na=exNumber(answer),nc=exNumber(correct);
  if(na&&nc&&(na.unit===nc.unit||!na.unit||!nc.unit)){
    const unitNote=na.unit&&nc.unit&&na.unit!==nc.unit?` Zwróć też uwagę na jednostkę: tu ${na.raw}, wymagane ${nc.raw}.`:'';
    if(na.value>nc.value)return `wartość za duża: ${answer} zamiast ${correct}.${/maksymaln|dopuszczaln|udźwig/.test(stemLow)?' Przekroczenie granicy z wykresu grozi przeciążeniem żurawia.':''}${unitNote}`;
    if(na.value<nc.value)return `wartość za mała: ${answer} zamiast ${correct}.${(/minimaln|odległoś/.test(stemLow)&&na.unit==='m')?' Mniejsza odległość niż wymagana nie zapewnia bezpieczeństwa.':''}${unitNote}`;
    if(unitNote)return `liczba ta sama, ale inna jednostka:${unitNote} Poprawnie: „${correct}”.`;
  }
  // 4) Osoba / instytucja: nazwij rolę błędnego aktora.
  const roleA=exRole(answer),roleC=exRole(correct);
  if(roleA&&roleC&&roleA[1]!==roleC[1])
    return `to rola innej osoby: ${roleA[1]} ${roleA[2]}, ale w tym pytaniu chodzi o: ${roleC[1]}.`;
  if(roleA&&/kto|przez kogo|wykonywane przez|wydaje|odpowiada/.test(stemLow)&&!roleC)
    return `${roleA[1].charAt(0).toUpperCase()}${roleA[1].slice(1)} ${roleA[2]} — to nie ta osoba/instytucja, o którą pyta treść. Właściwie: „${correct}”.`;
  // 5) Dokument.
  const docA=exDoc(answer),docC=exDoc(correct);
  if(docA&&docC&&docA[1]!==docC[1])
    return `inny dokument: ${docA[1]} — ${docA[2]}. Tu wymagany jest: ${docC[1]}.`;
  // 6) Antonimy i odwrócona zasada.
  const ant=exAntonym(answer,correct);
  if(ant)return `odwraca zasadę (${ant}): prawidłowo jest „${correct}”, a ten wariant mówi coś przeciwnego.`;
  // 7) Kwantyfikatory: za kategoryczna / za wąska odpowiedź.
  const absolute=/\b(zawsze|nigdy|wyłącznie|tylko|każdy|każda|wszyscy|bez wyjątku)\b/.test(aLow);
  const conditional=/\b(może|jeżeli|jeśli|gdy|na wniosek|zgodnie z|w zależności|dopuszczalne jest)\b/.test(cLow);
  if(absolute&&conditional)
    return `„${answer}” jest za kategoryczne: zasada nie działa zawsze/nigdy, tylko warunkowo — „${correct}”.`;
  if(conditional&&/\b(zawsze|nigdy|musi|obowiązkowo)\b/.test(cLow))
    return `„${answer}” jest za miękkie: tu nie ma wyboru ani warunku, obowiązuje „${correct}”.`;
  if(/\btylko\b/.test(aLow)&&!/\btylko\b/.test(cLow))
    return `zawęża zasadę słowem „tylko” — poprawna odpowiedź „${correct}” nie ma takiego ograniczenia.`;
  // 8) Termin / częstotliwość.
  const timeA=exTimePhrase(answer),timeC=exTimePhrase(correct);
  if(timeA&&timeC&&timeA!==timeC)
    return `inny termin: „${timeA}” zamiast „${timeC}”. ${/przed rozpoczęciem/.test(timeC)?'Oględziny/obsługę robi się przed każdą pracą, nie okresowo.':'Na egzaminie termin jest częścią zasady, nie dodatkiem.'}`;
  if(timeA&&/raz na|co \d|tygodniu|miesi/.test(timeA)&&/przed|każdorazowo|zawsze/.test(cLow))
    return `to termin okresowy („${timeA}”), a czynność z pytania wykonuje się „${correct}” — częściej i przed pracą.`;
  // 9) Częściowo prawdziwa: zawiera się w poprawnej albo dokłada warunek.
  const tokA=new Set(exTokens(answer)),tokC=new Set(exTokens(correct));
  const shared=[...tokA].filter(w=>tokC.has(w));
  if(tokA.size>=2&&shared.length===tokA.size&&tokC.size>tokA.size)
    return `częściowo prawdziwa, ale niepełna: brakuje elementu „${[...tokC].filter(w=>!tokA.has(w)).join(' ')}” z poprawnej odpowiedzi.`;
  if(tokC.size>=2&&shared.length===tokC.size&&tokA.size>tokC.size)
    return `dokłada warunek, którego nie ma w zasadzie: „${[...tokA].filter(w=>!tokC.has(w)).join(' ')}”. Poprawnie tylko: „${correct}”.`;
  if(shared.length>=2&&shared.length>=Math.min(tokA.size,tokC.size)-1){
    const diffA=[...tokA].filter(w=>!tokC.has(w)),diffC=[...tokC].filter(w=>!tokA.has(w));
    if(diffA.length&&diffC.length)
      return `brzmi podobnie, ale zmienia kluczowy element: „${diffA.join(' ')}” zamiast „${diffC.join(' ')}”.`;
  }
  // 9b) Mechanizmy żurawia: każdy robi inny ruch.
  const EX_MECH=[
    [/mechanizm obrotu/,'mechanizm obrotu obraca nadwozie wokół osi obrotu — zmienia kierunek pracy haka, ale nie zmienia wysięgu ani wysokości ładunku'],
    [/mechanizm jazdy/,'mechanizm jazdy przesuwa cały żuraw po torze/podłożu — zmienia położenie żurawia, a nie wysięg mierzony od osi obrotu do haka'],
    [/mechanizm podnoszenia|podnoszenia haka/,'mechanizm podnoszenia podnosi i opuszcza hak z ładunkiem — zmienia wysokość, a nie poziomy promień (wysięg)'],
    [/zmiany kąta położenia wysięgnika|zmiany wysięgu/,'mechanizm zmiany kąta położenia wysięgnika podnosi/opuszcza wysięgnik, przez co skraca lub wydłuża wysięg'],
    [/wodzeni|wodzak/,'mechanizm wodzenia przesuwa wózek z hakiem po wysięgniku poziomym, zmieniając wysięg — to on odpowiada za ruch wózka i zabezpieczenie przed skutkami zerwania liny wodzącej'],
    [/mechanizm opuszczania|opuszczania wysięgnika/,'opuszczanie wysięgnika wydłuża wysięg, a podnoszenie go skraca']
  ];
  const mechA=EX_MECH.find(([rx])=>rx.test(aLow)),mechC=EX_MECH.find(([rx])=>rx.test(cLow));
  if(mechA&&mechC&&mechA!==mechC)
    return `${mechA[1].charAt(0).toUpperCase()}${mechA[1].slice(1)}. Pytanie wymaga ruchu, który wykonuje: ${mechC[1]}.`;
  // 10) Znany element maszyny o innej funkcji.
  const part=machinePartInfo(answer);
  if(part)return `${part.name.charAt(0).toUpperCase()}${part.name.slice(1)} ${part.fn} — to inna funkcja niż ta, o którą pyta treść.`;
  // 11) Pytania o dozór: nazwij kategorię pomyłki.
  if(data.domain==='dozor'){
    const kindA=exDozorKind(answer),kindC=exDozorKind(correct);
    if(kindA&&kindC&&kindA!==kindC)
      return `myli ${kindA} z tym, o co pyta treść (${kindC}). Poprawnie: „${correct}”.`;
    if(kindA==='formę dozoru')return `inna forma dozoru: „${answer}” nie daje tego, o co pyta treść — właściwa jest forma „${correct}”.`;
    if(kindA==='rodzaj badania')return `inny rodzaj badania: „${answer}” wykonuje się w innej sytuacji niż opisana. Tu chodzi o: „${correct}”.`;
  }
  // 11b) Badania doraźne: termin okresowy albo inne zdarzenie niż wymagane.
  if(/doraźn/.test(stemLow)){
    if(/raz na|co \d|tygodniu|miesi|rok/.test(aLow))
      return `to termin okresowy („${answer}”), a badanie doraźne wykonuje się po konkretnym zdarzeniu lub zmianie — tu: „${correct}”.`;
    if(/^po /.test(aLow))
      return `to inne zdarzenie niż to, które w tym pytaniu uruchamia badanie doraźne eksploatacyjne. Wymagane jest: „${correct}”.`;
  }
  if(/nie dotyczy/.test(aLow))
    return `twierdzi, że zagadnienie w ogóle nie występuje („${answer}”), a pytanie wymaga jego definicji/zasady: „${correct}”.`;
  if(/stosunek|procentowo/.test(aLow)&&/klas[ayę]/.test(cLow))
    return `podaje sam stosunek/procent, a poprawna definicja opiera się na klasach: „${correct}”.`;
  // 12) Działania niebezpieczne.
  if(/przewozi|podnosi.{0,15}osób|przechodzić pod|pozostawić (ładunek|podniesiony)|kontynuować pracę|pracować dalej/.test(aLow))
    return `to działanie niebezpieczne i niedopuszczalne przy pracy żurawiem. Prawidłowo: „${correct}”.`;
  // 13) Fallback konkretny: cytuj oba warianty i zasadę dziedzinową.
  const domainWhy={
    dozor:'w przepisach liczy się dokładny podmiot, rodzaj badania i termin',
    documents:'liczy się właściwy dokument i kto go potwierdza',
    mounting:'liczy się konfiguracja i etap montażu opisany w pytaniu',
    load:'liczy się zależność konfiguracja → wysięg → dopuszczalne obciążenie',
    rigging:'liczy się bezpieczne podwieszenie i prowadzenie ładunku',
    electric:'liczy się usunięcie zagrożenia elektrycznego i wymagana odległość',
    weather:'granice pracy określa instrukcja urządzenia',
    hydraulic:'każdy element hydrauliki ma inną rolę: przepływ, sterowanie, odbiornik',
    safety:'najpierw zagrożenie i zabezpieczenie, potem działanie',
    operation:'liczą się warunki kontroli i reakcja na nieprawidłowy wynik',
    earthworks:'liczą się stateczność gruntu, ustawienie maszyny i kolejność robót',
    mechanics:'element rozpoznaje się po funkcji, nie po samej nazwie',
    mechanisms:'każdy mechanizm żurawia wykonuje inny ruch: obrót, jazda, podnoszenie albo zmiana wysięgu',
    definition:'pytanie wymaga dokładnej definicji pojęcia'
  }[data.domain]||'liczy się dokładne spełnienie warunku z pytania';
  return `„${answer}” nie spełnia warunku pytania — ${domainWhy}. Właściwie: „${correct}”.`;
}

window.explanationHTML=function(q,selectedIndex=null,expanded=false){
  const d=teachingExplanation(q),st=learningStatusFor(q);
  const alternatives=(q.a||[]).map((answer,i)=>`<li class="${i===d.correctIndex?'goodText':''}"><b>${letter(i)}. ${escapeHtml(clean(answer))}</b><br><span>${i===d.correctIndex?'✅':'❌'} ${escapeHtml(answerReason(q,i,d))}</span></li>`).join('');
  return `<div class="assistant-head"><span class="assistant-icon">🧠</span><div><b>Wyjaśnienie</b><span class="small">${d.label[0]} ${escapeHtml(d.label[1])}</span></div></div>
    <div class="assistant-correct"><span>✅ Poprawna odpowiedź</span><b>${letter(d.correctIndex)}. ${escapeHtml(d.correct)}</b></div>
    <div class="assistant-section assistant-human"><b>💡 Dlaczego?</b><p>${escapeHtml(d.why)}</p></div>
    <div class="assistant-section memory-tip"><b>🧠 Zapamiętaj</b><p>${escapeHtml(d.memory)}</p></div>
    ${expanded?`<div class="assistant-section"><b>🔎 Odpowiedzi po kolei</b><ul class="answer-reasons">${alternatives}</ul></div>`:''}
    ${st}<div class="assistant-actions"><button class="secondary mini-btn" onclick="showExplanation(${q.id},${selectedIndex===null?'null':Number(selectedIndex)},${expanded?'false':'true'})">${expanded?'Zwiń':'🔎 Dlaczego inne są złe?'}</button><button class="secondary mini-btn" onclick="showUnifiedMentor()">🧠 Mentor</button></div>`;
};

// === 7.4.0: obsługa codzienna, hamulec frustracji, mapa słabych punktów ===
// Trzy narzędzia pod powtórkę egzaminu na żuraw wieżowy:
// 1) tryb „Obsługa codzienna” — sesje tylko z pytań o oględziny, czynności
//    przed/w trakcie/po pracy, dziennik, usterki i obowiązki obsługującego,
// 2) hamulec frustracji — po 3 błędach z rzędu propozycja przerwy z
//    wyjaśnieniami ostatnich błędów (bez blokowania nauki na siłę),
// 3) mapa słabych punktów — najczęściej mylone pytania ze state.stats.
// Warstwa nie zmienia treści pytań, klucza, SRS, Mentora ani zapisanych
// postępów; sesje idą przez istniejące startNew()/startWeakPool(), więc
// odpowiedzi zapisują się dokładnie tak samo jak w zwykłej nauce.

const SESSION740={kind:null,brakeStreak:0,brakeRecent:[],brakeTimer:null,brakeLeft:0};

// --- 1) Obsługa codzienna: wybór pytań z istniejącej bazy ---
// Punktacja treści pytania (i poprawnej odpowiedzi przy zgłoszeniach).
// Próg >= 3 daje w bazie żurawi 82 pytania: oględziny, czynności przed i po
// pracy, obowiązki obsługującego/operatora, dziennik konserwacji, usterki
// i reakcje na nie, ocena stanu technicznego, kleszcze wiatrowe.
// Czysty dozór (badania okresowe/odbiorcze/doraźne, formy dozoru) jest
// odrzucany, bo to teoria przepisów, a nie codzienna obsługa.
function dailyMaintenanceScore(q){
  const stem=clean(q.q).toLowerCase();
  const correct=clean((q.a&&q.a[q.correct])||q.correctText||'').toLowerCase();
  const all=`${stem} ${correct}`;
  let s=0;
  const add=(n,rx,text)=>{if(rx.test(text||stem))s+=n};
  add(5,/obsług[aię] codzienn|oględzin/);
  add(4,/ocen[ayę] stanu technicznego/);
  add(4,/przed (rozpoczęciem|przystąpieniem|uruchomieniem)|czynności przed|przed pracą/);
  add(4,/po zakończeniu pracy|po zakończeniu zmiany|pozostawieni[ea] żurawia|opuszczając stanowisko/);
  add(4,/odmówić pracy|odmowy pracy/);
  add(3,/obowiązk|obowiązkiem|zobowiązan/);
  add(3,/obsługując\w*[^.]{0,60}(powinien|powinna|musi|nie wolno|zobowiązan|przerywa|przerwać|podjąć pracę|sprawdza|kontroluje|wykonuje)/);
  add(3,/operator (powinien|powinna|ma obowiązek|zobowiązan|musi)/);
  add(2,/obsługując/);
  add(3,/dziennik|wpis\w* do|książk[aię]/);
  add(3,/usterk|niesprawn/);
  add(2,/uszkodzen/);
  add(2,/zgłos|zgłosi/,all);
  add(2,/kontrol[aięę]|sprawdza|sprawdzić|sprawdzenie/);
  add(2,/kleszcz/);
  add(2,/przerw(ać|anie|ywa) prac|zaprzesta|wstrzyma\w* prac|nie (wolno|może|należy) (rozpocz|prac|eksploat|uruchom)/);
  add(2,/w przypadku (stwierdzenia|dostrzeżenia|wykrycia|zauważenia|awarii|uszkodzenia)/);
  add(2,/czynności zabronione/);
  add(1,/przegląd|konserwacj/);
  add(1,/w trakcie pracy|podczas pracy/);
  if(/badani[ea] (okresow|odbiorcz|doraźn)|form[ayę] dozoru|dozór (pełny|ograniczony|uproszczony)/.test(stem))s-=6;
  if(/zaświadczeni[ea] kwalifikacyjn|kandydat na obsługującego|uprawnieni[ae] do obsługi/.test(stem)&&!/oględzin|przed|obowiązk/.test(stem))s-=4;
  if(/montaż|demontaż|klatkowan/.test(stem)&&!/przed|oględzin|usterk/.test(stem))s-=3;
  return s;
}
function dailyMaintenanceQuestions(list){
  return (list||QUESTIONS).filter(q=>dailyMaintenanceScore(q)>=3);
}
// Wybór sesji: najpierw pytania zaległe/słabe/nowe (smartWeight SRS),
// kolejność w sesji mieszana, żeby nie zaczynać od najtrudniejszego.
function dailyMaintenancePool(count){
  const all=dailyMaintenanceQuestions();
  const n=Math.max(1,Math.min(Number(count)||20,all.length));
  const selected=[...all].sort((a,b)=>smartWeight(b)-smartWeight(a)).slice(0,n);
  return shuffle(selected);
}
function dailyMaintenanceStats(){
  const pool=dailyMaintenanceQuestions();
  let seen=0,attempts=0,correct=0,weak=0;
  pool.forEach(q=>{
    const x=state.stats[q.id];if(!x||!x.attempts)return;
    seen++;attempts+=Number(x.attempts)||0;correct+=Number(x.correct)||0;
    if((Number(x.wrong)||0)>0&&weakProgress(x)<WEAK_TARGET)weak++;
  });
  return {total:pool.length,seen,attempts,correct,pct:attempts?Math.round(correct/attempts*100):0,weak};
}

// --- 3) Mapa słabych punktów: ranking ze state.stats ---
function weakMapRanking(list,stats,limit){
  const qs=list||QUESTIONS,st=stats||state.stats||{};
  return qs.map(q=>{
    const x=st[q.id];if(!x)return null;
    const attempts=Number(x.attempts)||0,wrong=Number(x.wrong)||0,correct=Number(x.correct)||0;
    if(!attempts||!wrong)return null;
    return {q,attempts,wrong,correct,pct:Math.round(correct/attempts*100),
      srsLevel:Number(x.srsLevel)||0,weakStreak:Math.max(0,Math.min(WEAK_TARGET,Number(x.weakStreak)||0))};
  }).filter(Boolean)
    .sort((a,b)=>b.wrong-a.wrong||a.pct-b.pct||b.attempts-a.attempts||a.q.id-b.q.id)
    .slice(0,Math.max(1,Number(limit)||20));
}

// --- 2) Hamulec frustracji: licznik błędów z rzędu w sesji nauki ---
function frustrationBrakeEnabled(){
  return !(state.settings&&state.settings.frustrationBrake===false);
}
function brakeRegisterAnswer(isGood,item,idx){
  if(isGood){SESSION740.brakeStreak=0;SESSION740.brakeRecent=[];return false}
  SESSION740.brakeStreak++;
  if(item)SESSION740.brakeRecent.push({item,idx});
  return SESSION740.brakeStreak>=3;
}
function stopBrakeTimer(){
  if(SESSION740.brakeTimer){clearInterval(SESSION740.brakeTimer);SESSION740.brakeTimer=null}
}
function brakeReset(){
  SESSION740.brakeStreak=0;SESSION740.brakeRecent=[];stopBrakeTimer();
}
addAnswerEffect(({item,idx,isGood})=>{
  if(examSimulator||mode!=='learn')return;
  const hit=brakeRegisterAnswer(isGood,item,idx);
  if(!hit)return;
  if(frustrationBrakeEnabled())setTimeout(showFrustrationBrake,350);
  else brakeReset();
});

// --- Rodzaj sesji (podsumowanie na ekranie wyniku) ---
function setSessionKind740(kind){
  SESSION740.kind=kind||null;
  try{
    if(kind)sessionStorage.setItem('udt_session_kind_740',kind);
    else sessionStorage.removeItem('udt_session_kind_740');
  }catch(e){}
}
function sessionKind740(){
  if(SESSION740.kind)return SESSION740.kind;
  try{return sessionStorage.getItem('udt_session_kind_740')}catch(e){return null}
}

// --- UI: pasek na Start, panele, nakładka hamulca ---
function hide740Panels(){
  document.getElementById('dailyPanel')?.classList.add('hidden');
  document.getElementById('weakMapPanel')?.classList.add('hidden');
}
function brakeToggleHTML(){
  const on=frustrationBrakeEnabled();
  return `<div class="brake-toggle-row"><span>⏸️ <b>Hamulec frustracji</b> — po 3 błędach z rzędu aplikacja zaproponuje przerwę i pokaże wyjaśnienia. Nic na siłę.</span><button class="secondary mini-btn brake-toggle-btn" onclick="toggleFrustrationBrake()">${on?'Wyłącz':'Włącz'}</button></div>`;
}
function toggleFrustrationBrake(){
  state.settings=state.settings||{};
  state.settings.frustrationBrake=!frustrationBrakeEnabled();
  if(!state.settings.frustrationBrake)brakeReset();
  saveState();
  document.querySelectorAll('.brake-toggle-btn').forEach(b=>b.textContent=frustrationBrakeEnabled()?'Wyłącz':'Włącz');
}
function ensure740UI(){
  const cont=document.getElementById('homeContinueBtn');
  if(cont&&!document.getElementById('tools740')){
    cont.insertAdjacentHTML('afterend',`<div id="tools740" class="tools740">
      <button onclick="showDailyMaintenance()">🔍 Obsługa codzienna</button>
      <button class="secondary" onclick="showWeakMap()">🗺️ Mapa słabych punktów</button>
      <button class="secondary" onclick="showOtcCards()">🏗️ Karty OTC (21)</button>
    </div>`);
  }
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('dailyPanel')){
    const el=document.createElement('div');
    el.id='dailyPanel';el.className='card hidden';
    app.insertBefore(el,footer);
  }
  if(app&&!document.getElementById('weakMapPanel')){
    const el=document.createElement('div');
    el.id='weakMapPanel';el.className='card hidden';
    app.insertBefore(el,footer);
  }
  if(!document.getElementById('brakeOverlay')){
    const el=document.createElement('div');
    el.id='brakeOverlay';el.className='brake-overlay hidden';
    el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.innerHTML='<div class="brake-card card"><div id="brakeBody"></div></div>';
    document.body.appendChild(el);
  }
}

function showDailyMaintenance(){
  ensure740UI();hideMainPanels();
  const panel=document.getElementById('dailyPanel');
  const d=dailyMaintenanceStats();
  const oralCount=(typeof ORAL_TASKS!=='undefined'&&ORAL_TASKS[activeMachine])?ORAL_TASKS[activeMachine].length:0;
  panel.innerHTML=`
    <div class="toolbar"><div><h1>🔍 Obsługa codzienna</h1>
    <div class="small">${escapeHtml(MACHINE_META[activeMachine].name)} — tylko pytania o oględziny, czynności przed/w trakcie/po pracy, dziennik, usterki i obowiązki obsługującego.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    ${d.total?`
    <div class="row" style="margin-top:12px">
      <div class="stat"><span class="small">Pula pytań</span><b>${d.total}</b></div>
      <div class="stat"><span class="small">Przerobione</span><b>${d.seen}/${d.total}</b></div>
      <div class="stat"><span class="small">Skuteczność</span><b>${d.attempts?d.pct+'%':'—'}</b></div>
      <div class="stat"><span class="small">Do poprawy</span><b>${d.weak}</b></div>
    </div>
    <p class="small" style="margin-top:12px">Krótka sesja, informacja od razu po każdej odpowiedzi. Aplikacja dobiera najpierw pytania zaległe, mylone i nowe, a odpowiedzi zapisują się do SRS tak samo jak w zwykłej nauce.</p>
    <div class="row" style="margin-top:8px">
      <button onclick="startDailyMaintenance(10)">▶ 10 pytań</button>
      <button onclick="startDailyMaintenance(20)">▶ 20 pytań</button>
      <button class="secondary" onclick="startDailyMaintenance(30)">▶ 30 pytań</button>
      ${oralCount?`<button class="secondary" onclick="showOralSetup()">🎙️ Karty ustne obsługi (${oralCount})</button>`:''}
      ${activeMachine==='cranes'?'<button class="secondary" onclick="showOtcCards()">🏗️ Karty OTC z wytycznych UDT (21)</button>':''}
    </div>`
    :`<p class="small" style="margin-top:12px">W tym module nie ma dość pytań o obsługę codzienną. Przełącz moduł na Żurawie wieżowe — tam pula jest największa.</p>`}
    ${brakeToggleHTML()}`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function startDailyMaintenance(count){
  const pool=dailyMaintenancePool(count);
  if(!pool.length){showDailyMaintenance();return}
  backToMenu();
  document.getElementById('mode').value='learn';
  activeWeaknessSession=false;
  startNew(pool);
  setSessionKind740('daily');
}

function showWeakMap(){
  ensure740UI();hideMainPanels();
  const panel=document.getElementById('weakMapPanel');
  const ranking=weakMapRanking(QUESTIONS,state.stats,20);
  const totalWeak=QUESTIONS.filter(q=>(Number(state.stats[q.id]?.wrong)||0)>0).length;
  panel.innerHTML=`
    <div class="toolbar"><div><h1>🗺️ Mapa słabych punktów</h1>
    <div class="small">${escapeHtml(MACHINE_META[activeMachine].name)} — pytania najczęściej mylone, od największej liczby błędów.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    ${ranking.length?`
    <div class="row" style="margin-top:12px">
      <button onclick="startWeakMapTraining(20)">🎯 Ćwicz tylko te (${ranking.length})</button>
      ${ranking.length>10?'<button class="secondary" onclick="startWeakMapTraining(10)">Ćwicz 10 najgorszych</button>':''}
    </div>
    <p class="small" style="margin-top:10px">Pokazano ${ranking.length} z ${totalWeak} pytań z błędami. Kliknij wiersz, żeby zobaczyć pytanie i wyjaśnienie. Sesja zapisuje się do SRS i treningu słabości jak zwykle.</p>
    <div class="weakmap-list">${ranking.map((x,i)=>`
      <button class="weakmap-row" onclick="openQuestionDetail(${x.q.id})">
        <span class="weakmap-rank">${i+1}</span>
        <span class="weakmap-text"><b>Pytanie ${x.q.id}</b><small>${escapeHtml(clean(x.q.q))}</small></span>
        <span class="weakmap-meta"><b>${x.wrong}× błąd</b><small>${x.pct}% skuteczności • ${x.attempts} ${attemptsWord761(x.attempts)} • słabość ${x.weakStreak}/${WEAK_TARGET}</small></span>
      </button>`).join('')}
    </div>`
    :`<p class="small" style="margin-top:12px">🌱 Jeszcze nie ma tu danych — żadne pytanie w tym module nie zostało pomylone. Zrób jedną sesję nauki, a mapa sama wskaże, co warto powtórzyć.</p>
    <div class="row" style="margin-top:8px"><button onclick="showSessionSetup()">📝 Nowa sesja ABC</button><button class="secondary" onclick="showDailyMaintenance()">🔍 Obsługa codzienna</button></div>`}
    ${brakeToggleHTML()}`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function startWeakMapTraining(count){
  const list=weakMapRanking(QUESTIONS,state.stats,count).map(x=>x.q);
  if(!list.length){showWeakMap();return}
  backToMenu();
  document.getElementById('mode').value='learn';
  // startWeakPool: trening słabości (5 sukcesów w odstępach) + SRS.
  startWeakPool(shuffle([...list]));
  setSessionKind740('weakmap');
}

// --- Hamulec frustracji: nakładka ---
function brakeWrongHTML(entry){
  const q=entry.item;
  let why='',memory='';
  try{
    const d=teachingExplanation(q);why=d.why;memory=d.memory;
  }catch(e){
    try{why=learningAssistantData(q,entry.idx).short}catch(_){}
  }
  return `<div class="brake-wrong">
    <b>Pytanie ${q.id}: ${escapeHtml(clean(q.q))}</b>
    <div class="badText">Twoja: ${letter(entry.idx)}. ${escapeHtml(clean(q.a[entry.idx]||''))}</div>
    <div class="goodText">Poprawna: ${letter(q.correct)}. ${escapeHtml(clean(q.correctText||q.a[q.correct]||''))}</div>
    ${why?`<p>💡 ${escapeHtml(why)}</p>`:''}
    ${memory?`<p>🧠 ${escapeHtml(memory)}</p>`:''}
  </div>`;
}
function showFrustrationBrake(){
  ensure740UI();
  const overlay=document.getElementById('brakeOverlay'),body=document.getElementById('brakeBody');
  if(!overlay||!body)return;
  const recent=SESSION740.brakeRecent.slice(-3);
  body.innerHTML=`
    <h1>⏸️ Trzy błędy z rzędu</h1>
    <p>To sygnał, nie wyrok. Zmęczona głowa myli się częściej — a te trzy pytania właśnie pokazały, co warto utrwalić. Przeczytaj wyjaśnienia na spokojnie i wybierz, co dalej.</p>
    ${recent.map(brakeWrongHTML).join('')}
    <div class="row brake-actions">
      <button onclick="startBrakeBreak()">🌿 Przerwa 2 minuty</button>
      <button class="secondary" onclick="brakeContinue()">Ćwiczę dalej</button>
      <button class="secondary" onclick="brakeFinishSession()">Zakończ sesję</button>
    </div>`;
  overlay.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function hideFrustrationBrake(){
  stopBrakeTimer();
  document.getElementById('brakeOverlay')?.classList.add('hidden');
}
function brakeContinue(){
  hideFrustrationBrake();brakeReset();
  document.getElementById('next')?.focus();
}
function brakeFinishSession(){
  hideFrustrationBrake();brakeReset();
  finish(false,true);
}
function startBrakeBreak(){
  ensure740UI();
  const body=document.getElementById('brakeBody');
  SESSION740.brakeLeft=120;
  const render=()=>{
    const m=Math.floor(SESSION740.brakeLeft/60),s=SESSION740.brakeLeft%60;
    body.innerHTML=`
      <h1>🌿 Przerwa</h1>
      <div class="brake-timer">${m}:${String(s).padStart(2,'0')}</div>
      <p>Odłóż telefon, rozprostuj plecy, napij się wody. Pytania poczekają — sesja jest zapisana w miejscu, w którym skończyłeś.</p>
      <div class="row brake-actions">
        <button class="secondary" onclick="brakeContinue()">Wróć do nauki teraz</button>
        <button class="secondary" onclick="brakeFinishSession()">Zakończ sesję</button>
      </div>`;
  };
  render();
  stopBrakeTimer();
  SESSION740.brakeTimer=setInterval(()=>{
    SESSION740.brakeLeft--;
    if(SESSION740.brakeLeft>0){render();return}
    stopBrakeTimer();
    try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}
    body.innerHTML=`
      <h1>✅ Przerwa skończona</h1>
      <p>Dwie minuty za Tobą. Wracamy do pytań na świeżo, czy kończymy na dziś? Obie opcje są dobre — liczy się to, że zrobiłeś sesję.</p>
      <div class="row brake-actions">
        <button onclick="brakeContinue()">Ćwiczę dalej</button>
        <button class="secondary" onclick="brakeFinishSession()">Zakończ sesję</button>
      </div>`;
  },1000);
}

// --- Podsumowanie sesji obsługi codziennej / mapy na ekranie wyniku ---
function appendSessionKindSummary740(kind){
  const result=document.getElementById('result');
  if(!result)return;
  document.getElementById('sessionKindSummary740')?.remove();
  const answeredCount=answersLog.length;
  const pct=answeredCount?Math.round(correct/answeredCount*100):0;
  const el=document.createElement('div');
  el.id='sessionKindSummary740';el.className='session-kind-summary';
  if(kind==='daily'){
    const d=dailyMaintenanceStats();
    el.innerHTML=`<b>🔍 Obsługa codzienna: ${correct}/${answeredCount} (${pct}%)</b>
      <p class="small">Cała pula to ${d.total} ${questionsWord761(d.total)}, przerobione ${d.seen}, do poprawy ${d.weak}. Krótkie sesje codziennie robią tu większą robotę niż jedna długa.</p>
      <div class="row"><button onclick="startDailyMaintenance(20)">▶ Jeszcze 20 z obsługi</button>
      <button class="secondary" onclick="showWeakMap()">🗺️ Mapa słabych punktów</button></div>`;
  }else{
    el.innerHTML=`<b>🗺️ Mapa słabych punktów: ${correct}/${answeredCount} (${pct}%)</b>
      <p class="small">Pytania z mapy wypadają z niej po pięciu poprawnych odpowiedziach rozłożonych w czasie — nie trzeba ich zaliczać na siłę jednego dnia.</p>
      <div class="row"><button onclick="showWeakMap()">🗺️ Zobacz mapę ponownie</button>
      <button class="secondary" onclick="showDailyMaintenance()">🔍 Obsługa codzienna</button></div>`;
  }
  const review=document.getElementById('reviewBox');
  result.insertBefore(el,review);
}

// --- Integracja z istniejącymi ekranami (łańcuch wrapperów jak wcześniej) ---
const _hideMainPanels740=window.hideMainPanels;
window.hideMainPanels=function(){_hideMainPanels740();hide740Panels()};
const _backToMenu740=window.backToMenu;
window.backToMenu=function(){hide740Panels();hideFrustrationBrake();brakeReset();_backToMenu740()};
const _showMachinePicker740=window.showMachinePicker;
window.showMachinePicker=function(addHistory=true){hide740Panels();hideFrustrationBrake();_showMachinePicker740(addHistory)};
const _showAcademy740=window.showAcademy;
if(typeof _showAcademy740==='function')window.showAcademy=function(){hide740Panels();_showAcademy740()};
const _showOralSetup740=window.showOralSetup;
if(typeof _showOralSetup740==='function')window.showOralSetup=function(){hide740Panels();_showOralSetup740()};
const _updateMachineUI740=window.updateMachineUI;
window.updateMachineUI=function(){_updateMachineUI740();hide740Panels()};
const _startNew740=window.startNew;
window.startNew=function(customPool=null){brakeReset();setSessionKind740(null);_startNew740(customPool)};
const _finish740=window.finish;
window.finish=function(completed=false,skipConfirm=false){
  const kind=sessionKind740();
  _finish740(completed,skipConfirm);
  const result=document.getElementById('result');
  if(result&&!result.classList.contains('hidden')){
    if(kind)appendSessionKindSummary740(kind);
    setSessionKind740(null);
    brakeReset();hideFrustrationBrake();
  }
};
window.addEventListener('DOMContentLoaded',()=>{ensure740UI()});

// === 7.6.0: tryby działowe + plan do powtórki egzaminu ===
// Działy = ta sama heurystyczna klasyfikacja co Mentor/gotowość/plan dnia
// (mentorCategory na treści pytania), więc liczby i skuteczność zgadzają się
// z tym, co pokazuje Mentor. Działa we wszystkich modułach, bo klasyfikacja
// nie jest ograniczona do żurawi. Sesje idą przez startNew(), odpowiedzi
// zapisują się do SRS jak w zwykłej nauce. Treść pytań i postępy bez zmian.

const DEPARTMENTS760=[
  ['Procedury awaryjne','🚨'],['Pierwsza pomoc','⛑️'],['Hydraulika i smarowanie','💧'],
  ['Silnik i chłodzenie','🔧'],['Stateczność i podłoże','⚖️'],['Osprzęt i zawiesia','🪝'],
  ['Energia elektryczna','⚡'],['BHP i organizacja pracy','🦺'],['Podwozie i jazda','🛞'],
  ['Dokumentacja i dozór','📜'],['Pozostałe','📦']
];

function departmentStats760(list,stats){
  const qs=list||QUESTIONS,st=stats||state.stats||{};
  const map={};
  DEPARTMENTS760.forEach(([name,icon])=>{map[name]={name,icon,total:0,seen:0,attempts:0,correct:0,wrong:0,pct:null,weakest:false}});
  qs.forEach(q=>{
    const d=map[mentorCategory(q.q)]||map['Pozostałe'];
    d.total++;
    const x=st[q.id];if(!x||!x.attempts)return;
    d.seen++;d.attempts+=Number(x.attempts)||0;d.correct+=Number(x.correct)||0;d.wrong+=Number(x.wrong)||0;
  });
  const out=DEPARTMENTS760.map(([name])=>map[name]);
  out.forEach(d=>{d.pct=d.attempts?Math.round(d.correct/d.attempts*100):null;d.smallPool=isSmallDepartment761(d)});
  // Najsłabszy dział: ta sama konwencja co Mentor (min. 2 próby,
  // najniższa skuteczność, przy remisie więcej błędów), a od 7.6.1 działy
  // o małej puli (<5 pytań w module) są pomijane, o ile istnieje dział
  // z sensowną pulą (weakestCats761 ma fallback na dotychczasowe zachowanie).
  const weak=weakestCats761(out).sort((a,b)=>a.pct-b.pct||b.wrong-a.wrong||b.attempts-a.attempts)[0];
  if(weak)weak.weakest=true;
  return out;
}
function departmentQuestions760(name,list){
  return (list||QUESTIONS).filter(q=>mentorCategory(q.q)===name);
}
// Sesja działu: najpierw zaległe/mylone/nowe (waga SRS smartWeight),
// kolejność w sesji mieszana, jak w obsłudze codziennej.
function departmentPool760(name,count,list,weightFn){
  const all=departmentQuestions760(name,list);
  const n=Math.max(1,Math.min(Number(count)||20,all.length));
  const w=weightFn||(q=>smartWeight(q));
  const selected=[...all].sort((a,b)=>w(b)-w(a)).slice(0,n);
  return shuffle(selected);
}
function departmentSessionCounts760(total){
  if(!total)return [];
  return [...new Set([10,20,30].map(n=>Math.min(n,total)))];
}

// --- Plan do powtórki egzaminu ---
function examPlanMetrics760(){
  const now=Date.now(),t0=srsStartOfToday();
  let seen=0,unseen=0,due=0,weak=0,remaining=0;
  const dueSet=new Set(srsDueQuestions().map(q=>q.id));
  QUESTIONS.forEach(q=>{
    const x=state.stats[q.id];
    const isSeen=!!(x&&x.attempts>0);
    if(isSeen)seen++;else unseen++;
    if(dueSet.has(q.id))due++;
    const isWeak=isWeakQuestion(q);if(isWeak)weak++;
    if(!isSeen||dueSet.has(q.id)||isWeak)remaining++;
  });
  const depts=departmentStats760();
  const weakest=depts.find(d=>d.weakest)||null;
  const todayQuestions=(typeof answersToday761==='function'?answersToday761():0);
  let otc=null;
  if(activeMachine==='cranes'&&typeof OTC_CARDS!=='undefined'){
    const s=otcStatsSummary();
    const todayOtc=OTC_CARDS.filter(c=>(Number(state.stats['otc:cranes:'+c.n]?.lastAttempt)||0)>=t0).length;
    otc={total:s.total,known:s.known,seen:s.seen,repeat:s.repeat,remaining:Math.max(0,s.total-s.known),today:todayOtc};
  }
  return {total:QUESTIONS.length,seen,unseen,due,weak,remaining,weakest,todayQuestions,otc,
    dailyGoal:Math.max(5,Math.min(200,Number(state.dailyGoal)||25))};
}
// Czysta funkcja planu (testowalna): info z examDateInfo(), metryki jak wyżej.
function examPlan760(info,m){
  const needsDate=!info||!info.raw||info.days===null||info.days<0;
  const studyDays=needsDate?null:Math.max(1,info.days);
  let dailyQuestions,dailyOtc=0;
  if(needsDate){
    dailyQuestions=m.dailyGoal;
    dailyOtc=m.otc?Math.min(3,Math.max(0,m.otc.remaining)):0;
  }else{
    dailyQuestions=Math.ceil(m.remaining/studyDays);
    if(info.days<=1)dailyQuestions=Math.min(dailyQuestions,30); // dzień przed/w dniu: lekka powtórka
    dailyQuestions=Math.max(m.remaining?10:0,Math.min(80,dailyQuestions));
    if(m.otc&&m.otc.remaining)dailyOtc=Math.max(1,Math.min(7,Math.ceil(m.otc.remaining/studyDays)));
  }
  const focus=[];
  if(m.due)focus.push(`powtórki SRS (${m.due} zaległych)`);
  if(m.weak)focus.push(`pytania mylone (${m.weak})`);
  if(m.weakest)focus.push(`najsłabszy dział: ${m.weakest.name} (${m.weakest.pct}%)`);
  if(m.unseen)focus.push(`nowe pytania (${m.unseen} nieprzerobionych)`);
  if(m.otc&&m.otc.remaining)focus.push(`karty OTC (${m.otc.remaining} do opanowania)`);
  if(!focus.length)focus.push('utrzymanie wyniku: symulator i losowe powtórki');
  const schedule=[];
  if(!needsDate){
    const n=Math.min(studyDays,7);
    for(let i=0;i<n;i++){
      schedule.push({offset:i,questions:dailyQuestions,otc:dailyOtc,
        focus:i===studyDays-1&&info.days<=7?'lekka powtórka i procedury':focus[i%focus.length]});
    }
  }
  return {needsDate,studyDays,dailyQuestions,dailyOtc,focus,schedule,
    coveragePct:m.total?Math.round(m.seen/m.total*100):0,
    otcPct:m.otc&&m.otc.total?Math.round(m.otc.known/m.otc.total*100):null,
    todayQuestionsDone:m.todayQuestions||0,
    todayOtcDone:m.otc?m.otc.today:0};
}
function examPlanPool760(count){
  const m=examPlanMetrics760();
  const dueSet=new Set(srsDueQuestions().map(q=>q.id));
  const score=q=>{
    let s=smartWeight(q);
    if(dueSet.has(q.id))s+=50;
    if(isWeakQuestion(q))s+=40;
    if(m.weakest&&mentorCategory(q.q)===m.weakest.name)s+=25;
    if(!(state.stats[q.id]?.attempts>0))s+=15;
    return s;
  };
  const n=Math.max(1,Math.min(Number(count)||20,QUESTIONS.length));
  return shuffle([...QUESTIONS].sort((a,b)=>score(b)-score(a)).slice(0,n));
}

// --- UI 7.6.0 ---
function hide760Panels(){
  document.getElementById('deptPanel')?.classList.add('hidden');
  document.getElementById('examPlanPanel')?.classList.add('hidden');
}
function ensure760UI(){
  ensure740UI();
  const tools=document.getElementById('tools740');
  if(tools&&!document.getElementById('deptBtn760')){
    tools.insertAdjacentHTML('beforeend',`
      <button class="secondary" id="deptBtn760" onclick="showDepartments()">📚 Działy</button>
      <button class="secondary" id="examPlanBtn760" onclick="showExamPlan()">📅 Plan do egzaminu</button>`);
  }
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('deptPanel')){
    const el=document.createElement('div');el.id='deptPanel';el.className='card hidden';app.insertBefore(el,footer);
  }
  if(app&&!document.getElementById('examPlanPanel')){
    const el=document.createElement('div');el.id='examPlanPanel';el.className='card hidden';app.insertBefore(el,footer);
  }
}
function deptButtons760(d,idx){
  const counts=departmentSessionCounts760(d.total);
  if(!counts.length)return '<span class="small">brak pytań w tym module</span>';
  return counts.map((n,i)=>`<button class="${i===1||counts.length===1?'':'secondary'} mini-btn" onclick="startDepartment(${idx},${n})">▶ ${n}</button>`).join('');
}
function showDepartments(){
  ensure760UI();hideMainPanels();
  const panel=document.getElementById('deptPanel');
  const depts=departmentStats760();
  const weakest=depts.find(d=>d.weakest);
  const weakestIdx=weakest?DEPARTMENTS760.findIndex(([n])=>n===weakest.name):-1;
  panel.innerHTML=`
    <div class="toolbar"><div><h1>📚 Tryby działowe</h1>
    <div class="small">${escapeHtml(MACHINE_META[activeMachine].name)} — każdy dział ma własną sesję 10/20/30 pytań. Klasyfikacja ta sama co w Mentorze, więc skuteczność zgadza się z gotowością do egzaminu. Najpierw zaległe, mylone i nowe. Działy oznaczone „mała pula” (mniej niż 5 pytań w tym module) nie są wskazywane jako najsłabsze — statystyka z kilku pytań nie jest rzetelna — ale ich sesja nadal działa.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    ${weakest?`<div class="dept-weakest-banner">
      <div><span>🎯 NAJSŁABSZY DZIAŁ</span><b>${weakest.icon} ${escapeHtml(weakest.name)} — ${weakest.pct}%</b>
      <small>${weakest.total} ${questionsWord761(weakest.total)} • przerobione ${weakest.seen} • ${weakest.wrong} ${errorsWord761(weakest.wrong)} w ${weakest.attempts} ${attemptsWord761(weakest.attempts)}. Zacznij od niego, reszta działów jest niżej.</small></div>
      <div class="row">${deptButtons760(weakest,weakestIdx)}</div>
    </div>`:`<p class="small" style="margin-top:12px">🌱 Za mało odpowiedzi, żeby wskazać najsłabszy dział. Wybierz dowolny dział poniżej — po kilku sesjach aplikacja sama wskaże priorytet.</p>`}
    <div class="dept-list">${depts.map((d,idx)=>`
      <div class="dept-row ${d.weakest?'dept-weakest':''}">
        <div class="dept-main">
          <b>${d.icon} ${escapeHtml(d.name)}${d.weakest?' <span class="dept-badge">najsłabszy</span>':''}${d.smallPool?` <span class="dept-badge dept-badge-small">mała pula · ${d.total} ${d.total===1?'pytanie':'pytania'}</span>`:''}</b>
          <small>${d.total} ${questionsWord761(d.total)} • przerobione ${d.seen}/${d.total} • skuteczność ${d.pct===null?'—':d.pct+'%'} • ${d.wrong} ${errorsWord761(d.wrong)}</small>
          <div class="mini-progress"><div style="width:${d.pct||0}%"></div></div>
        </div>
        <div class="row dept-actions">${deptButtons760(d,idx)}</div>
      </div>`).join('')}
    </div>
    ${brakeToggleHTML()}`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function startDepartment(idx,count){
  const name=(DEPARTMENTS760[idx]||[])[0];if(!name)return;
  const pool=departmentPool760(name,count);
  if(!pool.length){showDepartments();return}
  backToMenu();
  document.getElementById('mode').value='learn';
  activeWeaknessSession=false;
  startNew(pool);
  setSessionKind740('dept:'+encodeURIComponent(name));
}

function showExamPlan(){
  ensure760UI();hideMainPanels();
  const panel=document.getElementById('examPlanPanel');
  const info=examDateInfo(),m=examPlanMetrics760(),plan=examPlan760(info,m);
  const dateLabel=offset=>{
    const d=new Date();d.setDate(d.getDate()+offset);
    return offset===0?'Dziś':offset===1?'Jutro':d.toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'short'});
  };
  panel.innerHTML=`
    <div class="toolbar"><div><h1>📅 Plan do powtórki egzaminu</h1>
    <div class="small">${escapeHtml(MACHINE_META[activeMachine].name)} — pytania i karty OTC rozłożone na dni do terminu, z priorytetem słabości.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    ${plan.needsDate?`<div class="dept-weakest-banner">
      <div><span>📅 TERMIN EGZAMINU</span><b>${info.raw?'Termin '+escapeHtml(info.dateLabel)+' już minął':'Nie ustawiono terminu'}</b>
      <small>Ustaw datę powtórki, a plan policzy dzienny cel z zaległości, słabości i kart OTC. Bez daty pokazuję cel z ustawień: ${plan.dailyQuestions} pytań/dzień.</small></div>
      <div class="row"><input type="date" id="examPlanDateInput" value="">
      <button onclick="saveExamPlanDate()">Zapisz termin</button></div>
    </div>`:`<div class="dept-weakest-banner">
      <div><span>📅 TERMIN EGZAMINU</span><b>${escapeHtml(info.dateLabel)} — ${escapeHtml(info.label.toLowerCase())}</b>
      <small>${escapeHtml(examPhaseText(info))} Dni nauki do terminu: ${plan.studyDays}.</small></div>
      <div class="row"><input type="date" id="examPlanDateInput" value="${escapeHtml(info.raw)}">
      <button class="secondary" onclick="saveExamPlanDate()">Zmień termin</button></div>
    </div>`}
    <div class="row" style="margin-top:12px">
      <div class="stat"><span class="small">Cel na dziś: pytania</span><b>${plan.dailyQuestions}</b></div>
      <div class="stat"><span class="small">Zrobione dziś</span><b>${plan.todayQuestionsDone}</b></div>
      <div class="stat"><span class="small">Pokrycie bazy</span><b>${m.seen}/${m.total} (${plan.coveragePct}%)</b></div>
      <div class="stat"><span class="small">Zaległe / mylone / nowe</span><b>${m.due} / ${m.weak} / ${m.unseen}</b></div>
      ${m.otc?`<div class="stat"><span class="small">Karty OTC na dziś</span><b>${plan.dailyOtc}</b></div>
      <div class="stat"><span class="small">OTC opanowane</span><b>${m.otc.known}/${m.otc.total} (${plan.otcPct}%)</b></div>`:''}
    </div>
    <p class="small" style="margin-top:12px"><b>Priorytety planu:</b> ${plan.focus.map(escapeHtml).join(' → ')}.</p>
    <div class="row" style="margin-top:8px">
      <button onclick="startExamPlanSession()">▶ Sesja na dziś (${Math.min(plan.dailyQuestions,50)} pytań)</button>
      <button class="secondary" onclick="showDepartments()">📚 Działy</button>
      ${m.otc?'<button class="secondary" onclick="startOtcSimulator()">🎓 Symulator komisji OTC</button><button class="secondary" onclick="showOtcCards()">🏗️ Karty OTC (21)</button>':''}
    </div>
    ${plan.schedule.length?`<h2 style="margin-top:16px">Najbliższe dni</h2>
    <div class="dept-list">${plan.schedule.map(s=>`
      <div class="dept-row"><div class="dept-main"><b>${dateLabel(s.offset)}</b>
      <small>${s.questions} pytań${s.otc?` • ${s.otc} ${s.otc===1?'karta':'karty'} OTC`:''} • fokus: ${escapeHtml(s.focus)}</small></div></div>`).join('')}
    </div>`:''}
    ${brakeToggleHTML()}`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function saveExamPlanDate(){
  const input=document.getElementById('examPlanDateInput');if(!input)return;
  if(!input.value){
    if(typeof toastA==='function')toastA('Wybierz datę egzaminu, potem zapisz termin.');
    input.focus();return;
  }
  setExamDate(input.value,activeMachine);
  if(typeof toastA==='function')toastA('Termin egzaminu zapisany');
  showExamPlan();
}
function startExamPlanSession(){
  const plan=examPlan760(examDateInfo(),examPlanMetrics760());
  const pool=examPlanPool760(Math.min(plan.dailyQuestions,50));
  if(!pool.length){showExamPlan();return}
  backToMenu();
  document.getElementById('mode').value='learn';
  activeWeaknessSession=false;
  startNew(pool);
  setSessionKind740('examplan');
}

// --- Podsumowanie sesji działu / planu na ekranie wyniku ---
function appendSessionKindSummary760(kind){
  const result=document.getElementById('result');if(!result)return;
  document.getElementById('sessionKindSummary740')?.remove();
  const answeredCount=answersLog.length;
  const pct=answeredCount?Math.round(correct/answeredCount*100):0;
  const el=document.createElement('div');
  el.id='sessionKindSummary740';el.className='session-kind-summary';
  if(kind.startsWith('dept:')){
    const name=decodeURIComponent(kind.slice(5));
    const d=departmentStats760().find(x=>x.name===name);
    const idx=DEPARTMENTS760.findIndex(([n])=>n===name);
    el.innerHTML=`<b>📚 ${escapeHtml(name)}: ${correct}/${answeredCount} (${pct}%)</b>
      <p class="small">${d?`Cały dział to ${d.total} ${questionsWord761(d.total)}, przerobione ${d.seen}, skuteczność ${d.pct===null?'—':d.pct+'%'}, błędów ${d.wrong}.`:''} Krótkie sesje z jednego działu szybciej zamykają słabość niż losowy miks.</p>
      <div class="row"><button onclick="startDepartment(${idx},20)">▶ Jeszcze 20 z tego działu</button>
      <button class="secondary" onclick="showDepartments()">📚 Wszystkie działy</button></div>`;
  }else{
    const plan=examPlan760(examDateInfo(),examPlanMetrics760());
    el.innerHTML=`<b>📅 Plan do egzaminu: ${correct}/${answeredCount} (${pct}%)</b>
      <p class="small">Cel na dziś to ${plan.dailyQuestions} pytań${plan.dailyOtc?` i ${plan.dailyOtc} ${plan.dailyOtc===1?'karta':'karty'} OTC`:''}. ${plan.needsDate?'Ustaw termin egzaminu, żeby plan liczył się do konkretnej daty.':'Plan przelicza się sam po każdej sesji.'}</p>
      <div class="row"><button onclick="showExamPlan()">📅 Zobacz plan</button>
      ${examPlanMetrics760().otc?'<button class="secondary" onclick="startOtcSimulator()">🎓 Symulator komisji OTC</button>':''}</div>`;
  }
  result.insertBefore(el,document.getElementById('reviewBox'));
}

// --- Integracja z istniejącymi ekranami (łańcuch wrapperów) ---
const _hideMainPanels760=window.hideMainPanels;
window.hideMainPanels=function(){_hideMainPanels760();hide760Panels()};
const _backToMenu760=window.backToMenu;
window.backToMenu=function(){hide760Panels();_backToMenu760()};
const _showMachinePicker760=window.showMachinePicker;
window.showMachinePicker=function(addHistory=true){hide760Panels();_showMachinePicker760(addHistory)};
const _updateMachineUI760=window.updateMachineUI;
window.updateMachineUI=function(){_updateMachineUI760();hide760Panels()};
const _finish760=window.finish;
window.finish=function(completed=false,skipConfirm=false){
  const kind=sessionKind740();
  _finish760(completed,skipConfirm);
  const result=document.getElementById('result');
  if(result&&!result.classList.contains('hidden')&&kind&&(kind.startsWith('dept:')||kind==='examplan')){
    appendSessionKindSummary760(kind);
  }
};
window.addEventListener('DOMContentLoaded',()=>{ensure760UI()});
