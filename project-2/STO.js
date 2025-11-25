
  /* --- Utilities & Storage --- */
  const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const LS = {
    load(k,def){try{const v=localStorage.getItem(k);return v?JSON.parse(v):def}catch(e){return def}},
    save(k,v){localStorage.setItem(k,JSON.stringify(v))}
  }

  /* --- Timetable --- */
  const weekGrid = document.getElementById('weekGrid');
  let timetable = LS.load('slo_timetable',{});
  function renderTimetable(){
    weekGrid.innerHTML='';
    for(let i=0;i<7;i++){
      const key = DAYS[i];
      const dayData = (timetable[key]||[]);
      const day = document.createElement('div'); day.className='day card';
      const title = document.createElement('div'); title.className='daytitle'; title.textContent = key;
      day.appendChild(title);
      const list = document.createElement('div');
      dayData.forEach((s,idx)=>{
        const sub = document.createElement('div'); sub.className='subject';
        sub.innerHTML = `<div>${s}</div><div><button data-day="${key}" data-idx="${idx}" class="delSub">✖</button></div>`;
        list.appendChild(sub);
      })
      day.appendChild(list);
      const addBtn = document.createElement('button'); addBtn.textContent='Add Subject'; addBtn.className='btn ghost';
      addBtn.style.marginTop='8px'; addBtn.onclick = ()=>{
        const subj = prompt('Add subject for '+key);
        if(subj && subj.trim()){
          timetable[key] = timetable[key]||[]; timetable[key].push(subj.trim()); LS.save('slo_timetable',timetable); renderTimetable(); renderTimerSubjects();
        }
      }
      day.appendChild(addBtn);
      weekGrid.appendChild(day);
    }

    // delete handlers
    document.querySelectorAll('.delSub').forEach(btn=>{
      btn.onclick = (e)=>{
        const d = e.target.dataset.day; const idx = Number(e.target.dataset.idx);
        if(confirm('Delete this subject?')){
          timetable[d].splice(idx,1); LS.save('slo_timetable',timetable); renderTimetable(); renderTimerSubjects();
        }
      }
    })
  }

  /* --- To-Do List --- */
  let todos = LS.load('slo_todos',{});
  const todoContainer = document.getElementById('todoContainer');
  function renderTodos(){
    todoContainer.innerHTML='';
    DAYS.forEach(d=>{
      const grp = document.createElement('div'); grp.className='day-group card';
      const hdr = document.createElement('div'); hdr.style.display='flex'; hdr.style.justifyContent='space-between'; hdr.style.alignItems='center';
      hdr.innerHTML = `<strong>${d}</strong>`;
      const add = document.createElement('button'); add.className='btn ghost'; add.textContent='Add Task'; add.onclick=()=>{
        const t = prompt('Add task for '+d); if(t && t.trim()){ todos[d]=todos[d]||[]; todos[d].push({text:t.trim(),done:false}); LS.save('slo_todos',todos); renderTodos(); }
      }
      hdr.appendChild(add);
      grp.appendChild(hdr);
      const list = document.createElement('div'); list.style.marginTop='8px';
      (todos[d]||[]).forEach((it,idx)=>{
        const row = document.createElement('div'); row.className='todo-item';
        const cb = document.createElement('input'); cb.type='checkbox'; cb.checked = !!it.done; cb.onchange = ()=>{ todos[d][idx].done=cb.checked; LS.save('slo_todos',todos); }
        const span = document.createElement('div'); span.textContent = it.text; span.style.flex='1';
        const del = document.createElement('button'); del.className='btn ghost'; del.textContent='Delete'; del.onclick=()=>{ if(confirm('Delete task?')){ todos[d].splice(idx,1); LS.save('slo_todos',todos); renderTodos(); }}
        row.appendChild(cb); row.appendChild(span); row.appendChild(del);
        list.appendChild(row);
      })
      grp.appendChild(list);
      todoContainer.appendChild(grp);
    })
  }

  /* --- Notes --- */
  let notes = LS.load('slo_notes',{});
  const notesContainer = document.getElementById('notesContainer');
  document.getElementById('addNoteSubj').onclick = ()=>{
    const v = document.getElementById('newNoteSubj').value.trim(); if(!v) return alert('Enter a subject name');
    if(!notes[v]) notes[v]=''; LS.save('slo_notes',notes); document.getElementById('newNoteSubj').value=''; renderNotes(); renderTimerSubjects();
  }
  function renderNotes(){
    notesContainer.innerHTML='';
    Object.keys(notes).forEach(k=>{
      const wrap = document.createElement('div');
      const h = document.createElement('div'); h.className='note-subject'; h.textContent = k;
      const ta = document.createElement('textarea'); ta.value = notes[k]||''; ta.onchange = ()=>{ notes[k]=ta.value; LS.save('slo_notes',notes); }
      const del = document.createElement('button'); del.className='btn ghost'; del.textContent='Delete Subject'; del.onclick=()=>{ if(confirm('Delete subject and its notes?')){ delete notes[k]; LS.save('slo_notes',notes); renderNotes(); renderTimerSubjects(); }}
      wrap.appendChild(h); wrap.appendChild(ta); wrap.appendChild(del);
      notesContainer.appendChild(wrap);
    })
  }

  /* --- Timer --- */
  let timer = {running:false,remaining:1500,interval:null};
  const timerDisplay = document.getElementById('timerDisplay');
  const timerSubj = document.getElementById('timerSubj');
  function renderTimerSubjects(){
    const subs = [...new Set([].concat(...Object.values(timetable), Object.keys(notes), Object.keys(todos).filter(d=>todos[d]&&todos[d].length>0).flat()))].filter(Boolean);
    timerSubj.innerHTML=''; subs.forEach(s=>{const o=document.createElement('option'); o.value=s; o.textContent=s; timerSubj.appendChild(o)})
  }
  document.getElementById('startTimer').onclick = ()=>{
    const mins = Math.max(1,Number(document.getElementById('timerMin').value||25));
    timer.remaining = mins*60; timer.running=true; startCountdown();
  }
  document.getElementById('pauseTimer').onclick = ()=>{ timer.running=false; clearInterval(timer.interval); }
  document.getElementById('stopTimer').onclick = ()=>{ timer.running=false; clearInterval(timer.interval); timer.remaining=Number(document.getElementById('timerMin').value||25)*60; updateTimerDisplay(); }
  function startCountdown(){ clearInterval(timer.interval); timer.interval = setInterval(()=>{ if(!timer.running){ clearInterval(timer.interval); return } timer.remaining--; updateTimerDisplay(); if(timer.remaining<=0){ clearInterval(timer.interval); timer.running=false; onTimerComplete(); } },1000)}
  function updateTimerDisplay(){ const m = Math.floor(timer.remaining/60); const s = timer.remaining%60; timerDisplay.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` }
  function onTimerComplete(){ const subj = timerSubj.value||'Study Session'; notify(`${subj} — Timer complete!`); playBeep(); recordStudySession(subj); }
  function playBeep(){ try{ const ctx=new (window.AudioContext||window.webkitAudioContext)(); const o=ctx.createOscillator(); const g=ctx.createGain(); o.type='sine'; o.frequency.value=880; o.connect(g); g.connect(ctx.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+1); setTimeout(()=>o.stop(),1000);}catch(e){}
  }

  // simple study sessions log
  function recordStudySession(subj){ const logs = LS.load('slo_studylog',[]); logs.push({subject:subj,minutes: Math.round((Number(document.getElementById('timerMin').value)||25)),at:new Date().toISOString()}); LS.save('slo_studylog',logs); }

  
  /* --- Quotes --- */
  const QUOTES = [
    "Push yourself, because no one else is going to do it for you.",
    "Success is the sum of small efforts repeated day in and day out.",
    "Don't watch the clock; do what it does — keep going.",
    "Study while others are sleeping; work while others are loafing.",
    "The future depends on what you do today."
  ];
  const quoteText = document.getElementById('quoteText');
  function renderQuote(seed=null){ const idx = seed!==null?seed:(new Date()).getDate()%QUOTES.length; quoteText.textContent = '"'+QUOTES[idx]+'"'; }
  document.getElementById('nextQuote').onclick = ()=>{ renderQuote(Math.floor(Math.random()*QUOTES.length)); }

  /* --- Notifications --- */
  const notifyBtn = document.getElementById('notifyBtn');
  notifyBtn.onclick = async ()=>{ if('Notification' in window){ const p = await Notification.requestPermission(); if(p==='granted'){ alert('Notifications enabled'); } else { alert('Notifications blocked or dismissed'); } } else alert('Notifications not supported'); }
  function notify(msg){ if('Notification' in window && Notification.permission==='granted'){ new Notification('Student Life Organizer', {body:msg}); } else { console.log('Notify:',msg) } }

  /* --- Init --- */
  function init(){ renderTimetable(); renderTodos(); renderNotes(); renderTimerSubjects(); renderAttendance(); renderQuote(); updateTimerDisplay(); }
  init();

  // Save before unload
  window.addEventListener('beforeunload', ()=>{ LS.save('slo_timetable',timetable); LS.save('slo_todos',todos); LS.save('slo_notes',notes); LS.save('slo_attendance',attendance); })

  // Simple helpful keyboard shortcuts
  window.addEventListener('keydown', (e)=>{
    if(e.ctrlKey && e.key.toLowerCase()==='k'){ e.preventDefault(); document.getElementById('newNoteSubj').focus() }
  })

  // Service worker hint (uncomment to enable offline caching when deploying as files)
  // if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}) }

