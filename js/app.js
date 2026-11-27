(function(){
  "use strict";
  const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const WEEKDAYS=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  const FA='۰۱۲۳۴۵۶۷۸۹';
  const faNum=n=>String(n).replace(/[0-9]/g,d=>FA[+d]);
  const $=id=>document.getElementById(id);

  const jparts=d=>{const j=toJalali(d.getFullYear(),d.getMonth()+1,d.getDate());return{...j,wd:(d.getDay()+1)%7}};
  const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);x.setHours(0,0,0,0);return x};
  const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
  // storage (same keys as v2: existing data is preserved)
  const K_T='planner_tasks_v2',K_N='planner_notes_v2',K_TH='planner_theme';
  const load=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('ذخیره‌سازی ممکن نیست؛ حافظه مرورگر پر یا غیرفعال است.')}};
  let tasksDB=load(K_T),notesDB=load(K_N);
  let sel=today(),calView=new Date(sel),prio='medium',filter='all',query='';
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const list=(k=dateKey(sel))=>tasksDB[k]||(tasksDB[k]=[]);
  const PW={high:0,medium:1,low:2};
  // theme
  function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem(K_TH,t)}catch(e){}}
  let th='light';try{th=localStorage.getItem(K_TH)||'light'}catch(e){}
  setTheme(th);
  $('themeBtn').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  // toast
  let tt,undo=null;
  function toast(msg,fn){
    $('toastMsg').textContent=msg;undo=fn||null;$('toastBtn').hidden=!fn;
    $('toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('show'),5000);
  }
  $('toastBtn').onclick=()=>{if(undo)undo();undo=null;$('toast').classList.remove('show')};
  // render
  const esc=s=>{const d=document.createElement('div');d.textContent=s;return d.innerHTML};
  function renderHeader(){
    const p=jparts(sel);
    $('weekdayLabel').textContent=WEEKDAYS[p.wd];
    $('fullDateLabel').textContent=`${faNum(p.day)} ${MONTHS[p.month-1]} ${faNum(p.year)}`;
    const diff=Math.round((sel-today())/864e5),tag=$('relTag');
    const rel={0:'امروز','-1':'دیروز',1:'فردا'}[diff];
    tag.hidden=!rel;if(rel)tag.textContent=rel;
  }
  function stats(arr){const t=arr.length,d=arr.filter(x=>x.done).length;return{t,d,pct:t?Math.round(d/t*100):0}}
  function streak(){
    let n=0,d=today();
    if(!(tasksDB[dateKey(d)]||[]).some(x=>x.done))d=addDays(d,-1);
    while((tasksDB[dateKey(d)]||[]).some(x=>x.done)){n++;d=addDays(d,-1)}
    return n;
  }
  function renderTasks(){
    const all=list(),ul=$('taskList');ul.innerHTML='';
    let v=all.filter(t=>filter==='all'||(filter==='done')===t.done);
    if(query)v=v.filter(t=>t.text.toLowerCase().includes(query));
    v=v.map((t,i)=>[t,i]).sort((a,b)=>(a[0].done-b[0].done)||(PW[a[0].priority]-PW[b[0].priority])||(a[1]-b[1])).map(x=>x[0]);
    v.forEach(t=>{
      const li=document.createElement('li');li.dataset.p=t.priority;li.dataset.id=t.id;
      li.innerHTML=`<span class="prio-bar"></span>
        <button class="check ${t.done?'done':''}" data-a="chk" role="checkbox" aria-checked="${t.done}" aria-label="انجام شد">${t.done?'<i class="ico ico-check"></i>':''}</button>
        <span class="task-text ${t.done?'done':''}" data-a="edit" title="دوبار کلیک برای ویرایش">${esc(t.text)}</span>
        <button class="ed-btn" data-a="edit" aria-label="ویرایش"><i class="ico ico-pen"></i></button>
        <button class="del-btn" data-a="del" aria-label="حذف"><i class="ico ico-xmark"></i></button>`;
      ul.appendChild(li);
    });
    $('emptyState').hidden=v.length>0;
    $('emptyText').textContent=all.length?'موردی با این فیلتر پیدا نشد':'برای این روز هنوز کاری اضافه نکرده‌ای — یکی بنویس';
    const s=stats(all);
    $('statTotal').textContent=faNum(s.t);$('statDone').textContent=faNum(s.d);$('statLeft').textContent=faNum(s.t-s.d);
    $('statStreak').textContent=faNum(streak());
    $('progressNum').textContent=faNum(s.pct)+'٪';$('progressFill').style.width=s.pct+'%';$('pbar').setAttribute('aria-valuenow',s.pct);
  }
  function renderWeek(){
    const w=$('week');w.innerHTML='';let sum=0,cnt=0;
    for(let i=6;i>=0;i--){
      const d=addDays(sel,-i),a=tasksDB[dateKey(d)]||[],s=stats(a);
      if(s.t){sum+=s.pct;cnt++}
      const c=document.createElement('div');c.className='bar-col'+(i===0?' sel':'');
      c.innerHTML=`<span>${faNum(s.t?s.pct:0)}٪</span><div class="bar" style="height:${Math.max(6,s.pct*.8)}px" title="${faNum(s.d)} از ${faNum(s.t)}"><i style="height:100%"></i></div><span>${WEEKDAYS[jparts(d).wd].slice(0,3)}</span>`;
      if(!s.pct)c.querySelector('i').style.height='0';
      w.appendChild(c);
    }
    $('weekAvg').textContent=cnt?`· میانگین ${faNum(Math.round(sum/cnt))}٪`:'';
  }
  function renderNotes(){$('noteBox').value=notesDB[dateKey(sel)]||''}

  function monthOf(a){
    let d=new Date(a);d.setHours(0,0,0,0);
    while(jparts(d).day!==1)d.setDate(d.getDate()-1);
    const first=new Date(d),days=[];let c=new Date(first);
    do{days.push(new Date(c));c.setDate(c.getDate()+1)}while(jparts(c).day!==1);
    const m=jparts(first);
    return{first,offset:m.wd,days,label:`${MONTHS[m.month-1]} ${faNum(m.year)}`};
  }
  function renderCal(){
    const m=monthOf(calView),g=$('calGrid');$('calLabel').textContent=m.label;g.innerHTML='';
    ['ش','ی','د','س','چ','پ','ج'].forEach(w=>{const e=document.createElement('div');e.className='wd';e.textContent=w;g.appendChild(e)});
    for(let i=0;i<m.offset;i++){const e=document.createElement('div');e.className='cal-cell empty';g.appendChild(e)}
    const tk=dateKey(today()),sk=dateKey(sel);
    m.days.forEach(dt=>{
      const k=dateKey(dt),a=tasksDB[k]||[],b=document.createElement('button');
      b.className='cal-cell'+(k===tk?' today':'')+(k===sk?' selected':'')+(jparts(dt).wd===6?' fri':'');
      b.textContent=faNum(jparts(dt).day);
      if(a.length){const s=stats(a);if(s.pct===100)b.classList.add('alldone');const dot=document.createElement('span');dot.className='dot';b.appendChild(dot)}
      b.onclick=()=>{sel=dt;renderAll()};
      g.appendChild(b);
    });
  }
  function renderAll(){renderHeader();renderTasks();renderNotes();renderCal();renderWeek();renderViews()}
  const refresh=()=>{renderTasks();renderCal();renderWeek();renderViews()};
  // navigation
  const go=n=>{sel=addDays(sel,n);calView=new Date(sel);renderAll()};
  $('prevDay').onclick=()=>go(-1);$('nextDay').onclick=()=>go(1);
  $('gotoToday').onclick=()=>{sel=today();calView=new Date(sel);renderAll()};
  $('calNext').onclick=()=>{const m=monthOf(calView);calView=addDays(m.first,m.days.length);renderCal()};
  $('calPrev').onclick=()=>{calView=addDays(monthOf(calView).first,-1);renderCal()};
  // tasks
  $('prioSelect').onclick=e=>{
    const p=e.target.closest('.prio-pill');if(!p)return;
    document.querySelectorAll('.prio-pill').forEach(x=>x.classList.remove('active'));
    p.classList.add('active');prio=p.dataset.p;
  };
  function addTask(){
    const text=$('taskInput').value.trim();if(!text)return;
    list().push({id:uid(),text,done:false,priority:prio});
    save(K_T,tasksDB);$('taskInput').value='';refresh();
  }
  $('addBtn').onclick=addTask;
  $('taskInput').onkeydown=e=>{if(e.key==='Enter')addTask()};
  $('chips').onclick=e=>{
    const c=e.target.closest('.chip');if(!c)return;
    document.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');
    filter=c.dataset.f;renderTasks();
  };
  $('search').oninput=e=>{query=e.target.value.trim().toLowerCase();renderTasks()};

  function startEdit(li){
    const id=li.dataset.id,t=list().find(x=>x.id===id),span=li.querySelector('.task-text');if(!t)return;
    const inp=document.createElement('input');inp.className='edit-input';inp.value=t.text;inp.maxLength=200;inp.setAttribute('aria-label','ویرایش کار');
    span.replaceWith(inp);inp.focus();inp.select();
    let fin=false;
    const done=ok=>{if(fin)return;fin=true;const v=inp.value.trim();if(ok&&v&&v!==t.text){t.text=v;save(K_T,tasksDB)}renderTasks()};
    inp.onkeydown=e=>{if(e.key==='Enter')done(true);if(e.key==='Escape')done(false)};
    inp.onblur=()=>done(true);
  }
  $('taskList').onclick=e=>{
    const b=e.target.closest('[data-a]');if(!b)return;
    const li=b.closest('li'),a=b.dataset.a,arr=list(),i=arr.findIndex(x=>x.id===li.dataset.id);if(i<0)return;
    if(a==='chk'){arr[i].done=!arr[i].done;save(K_T,tasksDB);refresh()}
    else if(a==='del'){
      const [rm]=arr.splice(i,1),key=dateKey(sel);save(K_T,tasksDB);refresh();
      toast('کار حذف شد',()=>{(tasksDB[key]||(tasksDB[key]=[])).splice(Math.min(i,list(key).length),0,rm);save(K_T,tasksDB);refresh()});
    }
    else if(a==='edit'&&b.classList.contains('ed-btn'))startEdit(li);
  };
  $('taskList').ondblclick=e=>{const s=e.target.closest('.task-text');if(s)startEdit(s.closest('li'))};

  $('clearDone').onclick=()=>{
    const key=dateKey(sel),prev=[...list()];
    if(!prev.some(t=>t.done))return;
    tasksDB[key]=prev.filter(t=>!t.done);save(K_T,tasksDB);refresh();
    toast('کارهای انجام‌شده پاک شد',()=>{tasksDB[key]=prev;save(K_T,tasksDB);refresh()});
  };
  $('carry').onclick=()=>{
    const key=dateKey(sel),nk=dateKey(addDays(sel,1)),left=list().filter(t=>!t.done);
    if(!left.length){toast('کار ناتمامی برای انتقال نیست');return}
    const before=[...list()],nBefore=[...list(nk)];
    tasksDB[key]=before.filter(t=>t.done);tasksDB[nk]=nBefore.concat(left);save(K_T,tasksDB);refresh();
    toast(`${faNum(left.length)} کار به فردا منتقل شد`,()=>{tasksDB[key]=before;tasksDB[nk]=nBefore;save(K_T,tasksDB);refresh()});
  };
  // notes (key captured at input time)
  let nt;
  $('noteBox').oninput=()=>{
    const key=dateKey(sel),val=$('noteBox').value;clearTimeout(nt);
    nt=setTimeout(()=>{if(val.trim())notesDB[key]=val;else delete notesDB[key];save(K_N,notesDB)},300);
  };
  // backup / restore / print
  $('exportBtn').onclick=()=>{
    const blob=new Blob([JSON.stringify({app:'ak-planner',version:4,tasks:tasksDB,notes:notesDB,habits,goals},null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`ak-planner-backup-${dateKey(today())}.json`;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  $('importBtn').onclick=()=>$('importFile').click();
  $('importFile').onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const d=JSON.parse(r.result);
        if(!d||typeof d.tasks!=='object'||Array.isArray(d.tasks))throw 0;
        if(!confirm('اطلاعات فعلی با فایل پشتیبان جایگزین شود؟'))return;
        tasksDB=d.tasks;notesDB=(d.notes&&typeof d.notes==='object')?d.notes:{};
        if(d.habits&&Array.isArray(d.habits.list))habits=d.habits;if(d.goals&&Array.isArray(d.goals.list))goals=d.goals;save(K_H,habits);save(K_G,goals);save(K_T,tasksDB);save(K_N,notesDB);renderAll();toast('بازیابی با موفقیت انجام شد');
      }catch(err){toast('فایل پشتیبان معتبر نیست')}
    };
    r.readAsText(f);e.target.value='';
  };
  $('printBtn').onclick=()=>window.print();
  // focus timer
  let tMin=25,tLeft=25*60,tInt=null;
  const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  function tDraw(){$('tTime').textContent=fmt(tLeft);document.title=tInt?`${fmt(tLeft)} · AK Planner`:'AK Planner | پلنر و مدیریت روزانه'}
  function tStop(){clearInterval(tInt);tInt=null;$('tGo').textContent='شروع'}
  function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);g.gain.value=.08;o.frequency.value=880;o.start();o.stop(c.currentTime+.5)}catch(e){}}
  $('tGo').onclick=()=>{
    if(tInt){tStop();tDraw();return}
    const end=Date.now()+tLeft*1000;$('tGo').textContent='توقف';
    tInt=setInterval(()=>{
      tLeft=Math.max(0,Math.round((end-Date.now())/1000));tDraw();
      if(!tLeft){tStop();beep();toast('زمان تمام شد');tLeft=tMin*60;tDraw()}
    },250);tDraw();
  };
  $('tReset').onclick=()=>{tStop();tLeft=tMin*60;tDraw()};
  $('tModes').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    document.querySelectorAll('#tModes button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
    tMin=+b.dataset.m;tStop();tLeft=tMin*60;tDraw();
  };
  // shortcuts
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='/'){e.preventDefault();$('search').focus()}
    else if(e.key==='n'||e.key==='N'||e.key==='ی'){e.preventDefault();$('taskInput').focus()}
    else if(e.key==='ArrowRight')go(-1);
    else if(e.key==='ArrowLeft')go(1);
  });
  // views: week / habits / goals / stats
  const K_H='planner_habits_v1',K_G='planner_goals_v1';
  let habits=Array.isArray(load(K_H).list)?load(K_H):{list:[]};
  let goals=Array.isArray(load(K_G).list)?load(K_G):{list:[]};
  const VIEWS=['today','week','habits','goals','stats'];
  let view=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'today';
  function setView(v){
    view=v;try{history.replaceState(null,'','#'+v)}catch(e){}
    document.querySelectorAll('[data-view]').forEach(e=>e.hidden=e.dataset.view!==v);
    document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.v===v));
    renderViews();window.scrollTo(0,0);
  }
  $('tabs').onclick=e=>{const t=e.target.closest('.tab');if(t)setView(t.dataset.v)};
  function renderViews(){({week:renderWeekView,habits:renderHabits,goals:renderGoals,stats:renderStats})[view]?.()}

  function renderWeekView(){
    const box=$('weekView');box.innerHTML='';
    const start=addDays(sel,-jparts(sel).wd),tk=dateKey(today()),sk=dateKey(sel);
    let T=0,D=0;
    for(let i=0;i<7;i++){
      const d=addDays(start,i),k=dateKey(d),a=tasksDB[k]||[],s=stats(a),p=jparts(d);T+=s.t;D+=s.d;
      const c=document.createElement('div');c.className='day-card'+(k===tk?' today':'')+(k===sk?' cur':'');
      c.innerHTML=`<button class="dh" data-k="${k}"><b>${WEEKDAYS[p.wd]}</b><span>${faNum(p.day)} ${MONTHS[p.month-1]}</span><em>${faNum(s.d)}/${faNum(s.t)}</em></button><ul>${a.slice(0,6).map(t=>`<li class="${t.done?'d':''}" data-p="${t.priority}">${esc(t.text)}</li>`).join('')||'<li class="none">—</li>'}</ul>${a.length>6?`<small>+${faNum(a.length-6)} کار دیگر</small>`:''}`;
      box.appendChild(c);
    }
    $('weekTitle').textContent=`نمای هفتگی · ${faNum(D)} از ${faNum(T)} کار انجام شده`;
  }
  $('weekView').onclick=e=>{const b=e.target.closest('.dh');if(!b)return;sel=new Date(b.dataset.k+'T00:00:00');calView=new Date(sel);renderAll();setView('today')};

  const hStreak=h=>{let n=0,d=today();if(!h.days[dateKey(d)])d=addDays(d,-1);while(h.days[dateKey(d)]){n++;d=addDays(d,-1)}return n};
  function renderHabits(){
    const box=$('habitList');
    if(!habits.list.length){box.innerHTML='<div class="empty-state"><div class="big"><i class="ico ico-lg ico-seedling"></i></div>هنوز عادتی نساخته‌ای؛ یک عادت کوچک شروع کن</div>';return}
    const ds=[6,5,4,3,2,1,0].map(i=>addDays(today(),-i));
    box.innerHTML=habits.list.map(h=>`<div class="habit" data-id="${h.id}"><div class="hn"><b>${esc(h.name)}</b><small><i class="ico ico-fire"></i> ${faNum(hStreak(h))} روز متوالی</small></div><div class="hd">${ds.map(d=>{const k=dateKey(d),n=WEEKDAYS[jparts(d).wd];return `<button class="hb ${h.days[k]?'on':''}" data-k="${k}" title="${n}" aria-label="${n}" aria-pressed="${!!h.days[k]}">${n[0]}</button>`}).join('')}</div><button class="del-btn is-visible" data-a="hdel" aria-label="حذف عادت"><i class="ico ico-xmark"></i></button></div>`).join('');
  }
  function addHabit(){const n=$('habitInput').value.trim();if(!n)return;habits.list.push({id:uid(),name:n,days:{}});save(K_H,habits);$('habitInput').value='';renderHabits()}
  $('habitAdd').onclick=addHabit;$('habitInput').onkeydown=e=>{if(e.key==='Enter')addHabit()};
  $('habitList').onclick=e=>{
    const row=e.target.closest('.habit');if(!row)return;
    const i=habits.list.findIndex(x=>x.id===row.dataset.id);if(i<0)return;
    const hb=e.target.closest('.hb');
    if(hb){const h=habits.list[i];h.days[hb.dataset.k]?delete h.days[hb.dataset.k]:h.days[hb.dataset.k]=1;save(K_H,habits);renderHabits()}
    else if(e.target.closest('[data-a=hdel]')){const [rm]=habits.list.splice(i,1);save(K_H,habits);renderHabits();toast('عادت حذف شد',()=>{habits.list.splice(i,0,rm);save(K_H,habits);renderHabits()})}
  };

  function renderGoals(){
    const box=$('goalList');
    if(!goals.list.length){box.innerHTML='<div class="empty-state"><div class="big"><i class="ico ico-lg ico-bullseye"></i></div>هنوز هدفی ثبت نکرده‌ای؛ یک هدف قابل‌اندازه‌گیری بنویس</div>';return}
    box.innerHTML=goals.list.map(g=>{const p=Math.min(100,Math.round(g.cur/g.target*100));
      return `<div class="goal" data-id="${g.id}"><div class="gh"><b>${esc(g.title)}</b><span>${faNum(g.cur)} از ${faNum(g.target)}</span></div><div class="progress-bar"><i style="width:${p}%"></i></div><div class="ga"><button data-a="gm" aria-label="کم کن"><i class="ico ico-minus"></i></button><button data-a="gp" aria-label="زیاد کن"><i class="ico ico-plus"></i></button><em>${faNum(p)}٪</em><button class="del" data-a="gdel">حذف</button></div></div>`}).join('');
  }
  function addGoal(){const t=$('goalInput').value.trim(),n=Math.max(1,Math.min(1e5,parseInt($('goalTarget').value)||0));if(!t||!n)return;goals.list.push({id:uid(),title:t,target:n,cur:0});save(K_G,goals);$('goalInput').value='';renderGoals()}
  $('goalAdd').onclick=addGoal;$('goalInput').onkeydown=e=>{if(e.key==='Enter')addGoal()};
  $('goalList').onclick=e=>{
    const row=e.target.closest('.goal'),b=e.target.closest('[data-a]');if(!row||!b)return;
    const i=goals.list.findIndex(x=>x.id===row.dataset.id);if(i<0)return;const g=goals.list[i],a=b.dataset.a;
    if(a==='gp')g.cur=Math.min(g.target,g.cur+1);else if(a==='gm')g.cur=Math.max(0,g.cur-1);
    else if(a==='gdel'){const [rm]=goals.list.splice(i,1);save(K_G,goals);renderGoals();toast('هدف حذف شد',()=>{goals.list.splice(i,0,rm);save(K_G,goals);renderGoals()});return}
    save(K_G,goals);renderGoals();
  };

  function renderStats(){
    let T=0,D=0,best=0,run=0,prev=null;const pr={high:0,medium:0,low:0};
    Object.keys(tasksDB).sort().forEach(k=>{
      const a=tasksDB[k],d=a.filter(x=>x.done).length;T+=a.length;D+=d;a.forEach(x=>{if(x.done&&pr[x.priority]!=null)pr[x.priority]++});
      if(d){run=(prev&&Math.round((new Date(k+'T00:00:00')-new Date(prev+'T00:00:00'))/864e5)===1)?run+1:1;prev=k;best=Math.max(best,run)}
    });
    const k=(n,l)=>`<div class="kpi"><b>${faNum(n)}</b><span>${l}</span></div>`;
    $('statsBox').innerHTML=`<div class="kpis">${k(T,'کل کارهای ثبت‌شده')}${k(D,'کارهای انجام‌شده')}${k(T?Math.round(D/T*100):0,'درصد انجام (٪)')}${k(streak(),'روز متوالی فعلی')}${k(best,'بهترین رکورد')}</div>
      <div class="prio-stats"><span><i class="dot-p" data-p="high"></i>مهم: ${faNum(pr.high)}</span><span><i class="dot-p" data-p="medium"></i>متوسط: ${faNum(pr.medium)}</span><span><i class="dot-p" data-p="low"></i>کم‌اهمیت: ${faNum(pr.low)}</span></div>`;
    const h=$('heat');h.innerHTML='';
    const start=addDays(today(),-jparts(today()).wd-77),tk=today();
    for(let i=0;i<84;i++){
      const d=addDays(start,i),n=(tasksDB[dateKey(d)]||[]).filter(x=>x.done).length,c=document.createElement('i');
      c.className=(n?n>=6?'l4':n>=4?'l3':n>=2?'l2':'l1':'')+(d>tk?' fut':'');
      c.title=`${faNum(jparts(d).day)} ${MONTHS[jparts(d).month-1]}: ${faNum(n)} کار`;h.appendChild(c);
    }
  }

  // service worker
  if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('/sw.js').catch(()=>{});
  setView(view);

  // Roll over at midnight if the tab stays open
  let lastDay=dateKey(today());
  setInterval(()=>{const k=dateKey(today());if(k!==lastDay){lastDay=k;renderCal();renderHeader()}},60000);

  renderAll();
})();
