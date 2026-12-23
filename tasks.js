/* Wadner Labs Tasks: tasks and sub-tasks with an order, an optional due date and a project. They come from you, from an
   AI answer, from the AI itself (it proposes, you confirm) or from an imported file (.json or a .md checklist). A task can
   start a chat that knows the task. Everything is stored on this phone (encrypted when the app lock is on).
   Imported files and AI proposals are data: every string is cut to size and escaped before it is drawn. */
'use strict';
const TK_MAX=3000,TKP='wadnet.tkproj',TKS='wadnet.tksort';
let tkOpen=new Set(),tkShowDone=false,tkShowArch=false,tkCmDraft={};
const tkStr=(v,n)=>String(v??'').replace(/\r/g,'').slice(0,n);
const tkKids=id=>S.tasks.filter(t=>t.parent===id).sort((a,b)=>a.order-b.order);
const tkTops=()=>S.tasks.filter(t=>!t.parent);
/* archived: kept, but out of the list, the counts and what the AI is told is open. A sub-task follows its task */
const tkArch=t=>!!(t.arch||(t.parent&&(tkFind(t.parent)||{}).arch)),tkLive=()=>tkTops().filter(t=>!t.arch);
/* comments: the newest are at the bottom. A deleted one leaves only its id behind, so other phones drop it too */
const tkCms=t=>(t.comments||[]).filter(c=>!c.del);
const tkAddCm=(t,text)=>{const c=inTeam()&&tm()?{by:tm().uid,name:tm().name}:{by:'',name:''};(t.comments=t.comments||[]).push({id:uid(),...c,text:tkStr(text,4000).trim(),at:Date.now()});t.updated=Date.now();};
const tkFind=id=>S.tasks.find(t=>t.id===id);
const tkProjects=()=>[...new Set(tkLive().map(t=>t.project).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const tkLate=t=>!t.done&&t.due&&t.due<today();
function tkDue(d){if(!d)return '';const t0=new Date(today()+'T00:00'),x=new Date(d+'T00:00'),n=Math.round((x-t0)/864e5);
  return n===0?word('Today'):n===1?word('Tomorrow'):n===-1?word('Yesterday'):x.toLocaleDateString(LOC(),{month:'short',day:'numeric',...(x.getFullYear()!==t0.getFullYear()?{year:'numeric'}:{})});}
async function tkSave(){S.tasks=S.tasks.slice(0,TK_MAX);await DB.set(dk('tasks'),S.tasks);hookTasks();buildDocs();tkBadge();if(inTeam())tmTouch();}
function tkBadge(){const n=S.tasks.filter(t=>!t.done&&t.due&&t.due<=today()&&!tkArch(t)).length,d=$('tk-dot');if(d)d.hidden=!n;}
function tkNextOrder(parent,project){const sib=S.tasks.filter(t=>t.parent===parent&&(parent||t.project===project));return sib.length?Math.max(...sib.map(t=>t.order||0))+1:1;}
/* add one task and its sub-tasks; returns the new task */
function tkAdd(o,parent=null,src='me'){const now=Date.now(),p=parent?tkFind(parent):null;
  const t={id:uid(),key:tkStr(o.key||o.id,120),title:tkStr(o.title,200).trim()||'Untitled task',desc:tkStr(o.desc??o.description??o.notes,20000),
    project:p?p.project:tkStr(o.project,60).trim(),parent:p?p.id:null,order:0,due:okDate(o.due)?o.due:'',done:!!o.done,arch:o.archived&&!p?now:0,comments:[],created:now,updated:now,src,chats:[]};
  t.order=tkNextOrder(t.parent,t.project);S.tasks.push(t);
  (Array.isArray(o.subtasks||o.children||o.tasks)?(o.subtasks||o.children||o.tasks):[]).slice(0,200).forEach(s=>s&&tkAdd(s,t.id,src));return t;}
function tkDel(t){const gone=[t,...S.tasks.filter(x=>x.parent===t.id)];const ids=new Set(gone.map(x=>x.id));S.tasks=S.tasks.filter(x=>!ids.has(x.id));return gone;}
function tkMove(t,dir){const sib=t.parent?tkKids(t.parent):tkLive().filter(x=>x.project===t.project&&x.done===t.done).sort((a,b)=>a.order-b.order);
  const i=sib.indexOf(t),j=i+dir;if(i<0||j<0||j>=sib.length)return;const o=sib[j].order;sib[j].order=t.order;t.order=o;if(o===sib[j].order)t.order+=dir;tkSave();drawTasks();}

/* list items in an AI answer (bullets, numbers, checkboxes) become sub-tasks */
function tkListItems(text){return String(text||'').split('\n').map(l=>l.match(/^\s{0,3}(?:[-*•]|\d+[.)])\s+(?:\[[ xX]\]\s*)?(.+)$/)).filter(Boolean)
  .map(m=>plain(m[1]).replace(/\s+/g,' ').trim()).filter(s=>s.length>1).slice(0,40).map(s=>{const k=s.search(/[:–—]\s/);return k>3&&k<120?{title:s.slice(0,k).trim(),desc:s.slice(k+1).replace(/^[\s–—]+/,'')}:{title:s.slice(0,200)};});}

/* ---------- import: .json ({tasks:[...]} or a list) or a .md checklist ---------- */
function tkParseMd(text){const out=[];let project='',stack=[];
  String(text).split('\n').forEach(raw=>{const l=raw.replace(/\t/g,'  ');let m;
    if((m=l.match(/^#{1,3}\s+(.+)/))){project=plain(m[1]).trim().slice(0,60);stack=[];return;}
    if((m=l.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(\[[ xX]\]\s*)?(.+)$/))){const ind=m[1].length,s=plain(m[3]).trim(),k=s.search(/\s[–—]\s|:\s/);
      const it={title:(k>3&&k<160?s.slice(0,k):s).trim(),desc:k>3&&k<160?s.slice(k+1).replace(/^[\s:–—]+/,''):'',done:/x/i.test(m[2]||''),project,subtasks:[]};
      while(stack.length&&stack[stack.length-1].ind>=ind)stack.pop();
      (stack.length?stack[stack.length-1].it.subtasks:out).push(it);stack.push({ind,it});return;}
    if(stack.length&&l.trim()){const it=stack[stack.length-1].it;it.desc=(it.desc?it.desc+'\n':'')+l.trim().replace(/^>\s?/,'');}});
  return {tasks:out};}
function tkImportData(j){const list=Array.isArray(j)?j:Array.isArray(j.tasks)?j.tasks:null;if(!list)throw new Error('No tasks found in that file.');
  const def=tkStr(j.project,60).trim();let added=0,updated=0;
  const walk=(o,parent)=>{if(!o||typeof o!=='object')return;const project=parent?'':(tkStr(o.project,60).trim()||def),key=tkStr(o.key||o.id,120);
    const was=key?S.tasks.find(t=>t.key===key&&(t.parent?true:t.project===project)):null;
    if(was){was.title=tkStr(o.title,200).trim()||was.title;const d=o.desc??o.description??o.notes;if(d!=null)was.desc=tkStr(d,20000);if(okDate(o.due))was.due=o.due;if(o.done)was.done=true;was.updated=Date.now();updated++;
      (o.subtasks||o.children||[]).forEach(s=>walk(s,was.id));return;}
    const t=tkAdd({...o,project,subtasks:[]},parent,'import');added++;(Array.isArray(o.subtasks||o.children)?(o.subtasks||o.children):[]).slice(0,200).forEach(s=>walk(s,t.id));};
  list.slice(0,TK_MAX).forEach(o=>walk(o,null));return {added,updated};}
async function tkImport(e){const f=e.target.files[0];e.target.value='';if(!f)return;
  try{if(f.size>2e6)throw new Error('That file is too big for a task list (2 MB at most).');const txt=await f.text();let j;
    if(/\.json$/i.test(f.name)||/^\s*[\[{]/.test(txt)){try{j=JSON.parse(txt);}catch(x){throw new Error('That .json file could not be read.');}}else j=tkParseMd(txt);
    const r=tkImportData(j);await tkSave();drawTasks();toast(`${r.added} added${r.updated?`, ${r.updated} updated`:''}`);}
  catch(err){alert(err.message);}}
function tkExport(){const strip=t=>({id:t.key||t.id,title:t.title,...(t.desc?{desc:t.desc}:{}),...(t.due?{due:t.due}:{}),...(t.done?{done:true}:{}),...(t.arch?{archived:true}:{}),...(tkKids(t.id).length?{subtasks:tkKids(t.id).map(strip)}:{})});
  const data={app:'wadner-labs-tasks',version:1,exported:new Date().toISOString(),tasks:tkTops().sort((a,b)=>a.project.localeCompare(b.project)||a.order-b.order).map(t=>({...strip(t),project:t.project}))};
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='wadner-labs-tasks.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}

/* ---------- the Tasks page ---------- */
function drawTasks(){const box=$('tasks');if(!box)return;drawJobs();const proj=localStorage.getItem(TKP)||'',sort=localStorage.getItem(TKS)||'order',P=tkProjects();
  const chips=$('tk-chips');chips.innerHTML=P.length?[['','All'],...P.map(p=>[p,p])].map(([k,v])=>`<button class="chip${proj===k?' on':''}" data-p="${esc(k)}">${esc(v)}</button>`).join(''):'';
  chips.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{localStorage.setItem(TKP,b.dataset.p);drawTasks();});
  $('tk-sort').innerHTML=I(sort==='due'?'cal':'list','sm')+(sort==='due'?word('By due date'):word('My order'));$('tk-sort').setAttribute('aria-label',word('Sort'));const tq=($('tk-q').value||'').trim().toLowerCase();
  const hit=x=>(x.title+' '+(x.desc||'')+' '+(x.project||'')+' '+tkCms(x).map(c=>c.text).join(' ')).toLowerCase().includes(tq),kidHit=x=>!!tq&&tkKids(x.id).some(hit);
  const match=t=>(!proj||t.project===proj)&&(!tq||hit(t)||kidHit(t)),tops=tkLive().filter(match),arch=tkTops().filter(t=>t.arch&&match(t)).sort((a,b)=>b.arch-a.arch),open=tops.filter(t=>!t.done),done=tops.filter(t=>t.done);
  const n=open.length;$('tk-count').textContent=n?n+' '+word('open'):word('Nothing open');
  const ord=l=>sort==='due'?l.slice().sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.order-b.order):l.slice().sort((a,b)=>(!a.project)-(!b.project)||(a.project||'').localeCompare(b.project||'')||a.order-b.order);
  const row=(t,sub)=>{const k=tkKids(t.id),kd=k.filter(x=>x.done).length,isOpen=tkOpen.has(t.id)||kidHit(t);
    return `<div class="tk${sub?' sub':''}${t.done?' done':''}${tkLate(t)?' late':''}" data-id="${esc(t.id)}"><button class="chk" data-done aria-label="${t.done?'Mark not done':'Mark done'}">${I('check','sm')}</button>
      <button class="c" data-open><b>${esc(t.title)}</b><span class="meta">${t.due?`<span class="due">${I('cal','sm')}${esc(tkDue(t.due))}</span>`:''}${k.length?`<span>${kd}/${k.length} ${word('sub-tasks')}</span>`:''}${tkCms(t).length?`<span>${I('note','sm')}${tkCms(t).length}</span>`:''}${t.chats&&t.chats.length?`<span>${I('chat','sm')}${t.chats.length}</span>`:''}</span>${t.desc?`<span class="d">${esc((t.desc.split('\n').map(s=>s.trim()).find(Boolean)||'').slice(0,140))}</span>`:''}</button>
      <div class="ra"><button class="tk-ask" data-ask aria-label="Ask AI about this task">${I('spark','sm')}${word('Ask')}</button>${t.arch?`<button class="tk-ask" data-un>${word('Restore')}</button>`:''}${sort==='order'&&!t.done&&!tkArch(t)?`<div class="ud"><button data-up aria-label="Move up">${I('up','sm')}</button><button data-down aria-label="Move down">${I('down','sm')}</button></div>`:''}</div></div>
      ${k.length&&!sub?`<button class="tk-kids" data-kids aria-expanded="${isOpen}">${I(isOpen?'chevd':'chevr','sm')}${isOpen?word('Hide sub-tasks'):word('Show sub-tasks')}</button>${isOpen?`<div class="tk-subs">${k.map(x=>row(x,true)).join('')}</div>`:''}`:''}`;};
  let h='';if(!tops.length&&(tq||proj))h=`<p class="empty">${word('No tasks match.')}</p>`;else if(!tops.length&&arch.length)h=`<p class="empty">${word('Nothing open')}</p>`;else if(!tops.length)h=`<p class="empty">${word('No tasks yet. Tap + to add one, import a task file, or ask in Chat: “make me a task list for my next project”.')}</p>`;
  else{let last=null;ord(open).forEach(t=>{if(!proj&&sort==='order'&&t.project!==last){last=t.project;h+=`<div class="day">${esc(t.project||word('No project'))}</div>`;}h+=row(t,false);});
    if(!open.length)h+=`<p class="empty">${word('Everything here is done.')}</p>`;
    if(done.length)h+=`<details class="fold"${tkShowDone?' open':''}><summary>${word('Done')} (${done.length})</summary>${done.sort((a,b)=>b.updated-a.updated).map(t=>row(t,false)).join('')}<button type="button" class="btn sm" data-archdone>${I('box','sm')}${word('Archive all done')}</button></details>`;}
  if(arch.length)h+=`<details class="fold" data-arch${tkShowArch||tq?' open':''}><summary>${word('Archived')} (${arch.length})</summary>${arch.map(t=>row(t,false)).join('')}</details>`;
  box.innerHTML=h;const fd=box.querySelector('details.fold:not([data-arch])'),fa=box.querySelector('[data-arch]');if(fd)fd.ontoggle=()=>tkShowDone=fd.open;if(fa)fa.ontoggle=()=>{if(!tq)tkShowArch=fa.open;};
  const ad=box.querySelector('[data-archdone]');if(ad)ad.onclick=()=>tkArchive(done);
  box.querySelectorAll('.tk').forEach(el=>{const t=tkFind(el.dataset.id);if(!t)return;
    el.querySelector('[data-done]').onclick=()=>{t.done=!t.done;t.updated=Date.now();if(t.done&&!t.parent)tkKids(t.id).forEach(x=>x.done=true);
      if(!t.done&&t.parent){const p=tkFind(t.parent);if(p)p.done=false;}tkSave();drawTasks();};
    el.querySelector('[data-open]').onclick=()=>tkSheet(t);el.querySelector('[data-ask]').onclick=()=>tkChat(t);
    const un=el.querySelector('[data-un]');if(un)un.onclick=()=>tkRestore(t);const u=el.querySelector('[data-up]'),d=el.querySelector('[data-down]');if(u)u.onclick=()=>tkMove(t,-1);if(d)d.onclick=()=>tkMove(t,1);
    const kb=el.nextElementSibling;if(kb&&kb.matches('[data-kids]'))kb.onclick=()=>{tkOpen.has(t.id)?tkOpen.delete(t.id):tkOpen.add(t.id);drawTasks();};});}

/* archive tasks with their sub-tasks; Undo or Restore brings them back as they were */
function tkArchive(list){const now=Date.now(),L=list.filter(t=>!t.parent&&!t.arch);if(!L.length)return;L.forEach(t=>{t.arch=now;t.updated=now;});tkSave();drawTasks();
  undoBar(L.length>1?L.length+' '+word('tasks archived'):word('Task archived'),()=>{L.forEach(t=>{t.arch=0;t.updated=Date.now();});tkSave();drawTasks();});}
function tkRestore(t){t.arch=0;t.updated=Date.now();tkSave();drawTasks();toast(word('Back in your tasks'));}

/* add or edit a task on its own full page (like a note): ‹ back saves and goes up a level, Done saves and closes */
function tkClosePage(){document.querySelectorAll('.tkpage').forEach(p=>p.remove());if(!document.querySelector('.npage:not([hidden])'))document.body.classList.remove('npage-on');}
function tkSheet(o,opts={}){closeSheet();tkClosePage();const t=o&&o.id?o:null,p=t?(t.parent&&tkFind(t.parent)):(o&&o.parent&&tkFind(o.parent));const d=t||o||{};
  const subs=t?tkKids(t.id):[],list=(opts.subs||[]),proj=d.project||(p&&p.project)||localStorage.getItem(TKP)||'';
  const back=p?p.title:word('Tasks');
  const el=document.createElement('div');el.className='npage tkpage';el.setAttribute('role','dialog');el.setAttribute('aria-label',t?'Task':'New task');
  el.innerHTML=`<div class="np-top"><button class="np-back" type="button" data-back>${I('chevl','sm')}<span>${esc(back.length>22?back.slice(0,21)+'…':back)}</span></button><span class="sp"></span>
      <button class="btn sm pri" type="button" data-doneb>${word('Done')}</button></div>
    <form class="np-body tk-form" novalidate>
      <div class="tk-kind">${I('tasks','sm')}${t?(t.parent?word('Sub-task'):word('Task')):(p?word('New sub-task'):word('New task'))}${t&&t.done?` · ${word('Done')}`:''}${t&&tkArch(t)?` · ${word('Archived')}`:''}</div>
      <input name="title" class="np-title" maxlength="200" placeholder="${word('Task')}" aria-label="${word('Task')}" value="${esc(d.title||'')}">
      <div class="tk-grid">${p?'':`<label class="field"><span>${word('Project')}</span><input name="project" maxlength="60" list="tk-projs" value="${esc(proj)}" placeholder="Project name"></label><datalist id="tk-projs">${tkProjects().map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
        <label class="field"><span>${word('Due (optional)')}</span><input name="due" type="date" value="${esc(d.due||'')}"></label></div>
      <label class="field"><span>${word('Description')}</span><textarea name="desc" style="min-height:120px" placeholder="${word('What done looks like, links, notes.')}">${esc(d.desc||'')}</textarea></label>
      ${list.length?`<label class="row small"><input type="checkbox" name="mk" checked> ${word('Make the')} ${list.length} ${word('list items sub-tasks')}</label>`:''}
      ${opts.into?`<label class="row small"><input type="checkbox" name="into"> ${word('Add as sub-tasks of')} “${esc(opts.into.title)}”</label>`:''}
      ${t&&!t.parent?`<div class="tk-sh-subs"><div class="dh"><b>${word('Sub-tasks')}</b><span class="meta">${subs.filter(x=>x.done).length}/${subs.length}</span></div>
        ${subs.map(x=>`<div class="tk-li${x.done?' done':''}" data-id="${esc(x.id)}"><button type="button" class="chk" data-done aria-label="Done">${I('check','sm')}</button><button type="button" class="c" data-open>${esc(x.title)}${x.due?` <span class="muted small">· ${esc(tkDue(x.due))}</span>`:''}</button>${I('chevr','sm')}</div>`).join('')}
        <div class="tk-addsub"><input name="newsub" maxlength="200" placeholder="${word('Add a sub-task')}" aria-label="${word('Add a sub-task')}"><button type="button" class="btn sm" data-addsub>${I('plus','sm')}${word('Add')}</button></div></div>`:''}
      ${t&&t.chats&&t.chats.length?`<div class="tk-sh-subs"><div class="dh"><b>${word('Chats about this task')}</b></div>${t.chats.map(id=>S.chats.find(c=>c.id===id)).filter(Boolean).map(c=>`<button type="button" class="tk-chat" data-chat="${esc(c.id)}">${I('chat','sm')}${esc(c.title||'Chat')}</button>`).join('')||`<p class="small muted">${word('Those chats were deleted.')}</p>`}</div>`:''}
      ${t?`<div class="tk-sh-subs tk-cms"><div class="dh"><b>${word('Comments')}</b><span class="meta" data-cmn></span></div><div data-cml></div><div class="tk-addcm"><textarea name="cm" maxlength="4000" rows="1" placeholder="${word('Add a comment')}" aria-label="${word('Add a comment')}"></textarea><button type="button" class="btn sm" data-addcm>${I('plus','sm')}${word('Add')}</button></div></div>`:''}
      ${t?`<div class="tk-acts c2"><button class="btn" type="button" data-chat-new>${I('spark','sm')}${word('Ask AI')}</button>${!t.parent?`<button class="btn" type="button" data-sub>${I('plus','sm')}${word('Sub-task')}</button><button class="btn" type="button" data-arc>${I('box','sm')}${t.arch?word('Restore'):word('Archive')}</button>`:''}<button class="btn danger" type="button" data-del>${I('trash','sm')}${word('Delete')}</button></div>
        ${!t.parent&&jb.admin&&!/^gh:/.test(t.key)||hookHas('button')?`<div class="tk-acts c2">${!t.parent&&jb.admin&&!/^gh:/.test(t.key)?`<button class="btn" type="button" data-post>${I('upload','sm')}${word('Post as a paid job')}</button>`:''}${hookHas('button')?`<button class="btn" type="button" data-hook>${I('send','sm')}${word('Send to webhook')}</button>`:''}</div>`:''}`:''}
    </form>`;
  document.body.appendChild(el);document.body.classList.add('npage-on');requestAnimationFrame(()=>el.classList.add('in'));const f=el.querySelector('form');
  if(!t)setTimeout(()=>{const i=f.querySelector('[name=title]');if(i&&!i.value)i.focus();},60);
  const read=()=>{const v=Object.fromEntries(new FormData(f));return {title:tkStr(v.title,200).trim(),desc:tkStr(v.desc,20000),project:tkStr(v.project,60).trim(),due:okDate(v.due)?v.due:'',mk:!!v.mk,into:!!v.into};};
  let made=null;const v0=read();
  const store=()=>{const v=read();if(!v.title)return null;if(t){let ch=false;for(const k of ['title','desc','due',...(t.parent?[]:['project'])])if(v[k]!==v0[k]){t[k]=v[k];v0[k]=v[k];ch=true;if(k==='project')tkKids(t.id).forEach(x=>x.project=v.project);}if(ch)t.updated=Date.now();return t;} /* only what you changed, so a teammate's edit is not undone */
    if(made)return made;
    if(v.into&&opts.into){(v.mk&&list.length?list:[{title:v.title,desc:v.desc,due:v.due}]).forEach(s=>tkAdd(s,opts.into.id,opts.src||'chat'));return made=opts.into;}
    return made=tkAdd({title:v.title,desc:v.desc,project:v.project,due:v.due,subtasks:v.mk?list:[]},p?p.id:null,opts.src||'me');};
  const cm=f.querySelector('[name=cm]'),post=()=>{const s=cm?cm.value.trim():'';if(!s)return false;tkAddCm(t,s);cm.value='';cm.style.height='';delete tkCmDraft[t.id];return true;};
  const finish=up=>{const had=!t&&!made,r=store();if(t)post();if(r)tkSave();tkClosePage();drawTasks();if(r&&had)toast(word('Added to Tasks'));if(up&&p)tkSheet(p);};
  el.querySelector('[data-back]').onclick=()=>finish(true);el.querySelector('[data-doneb]').onclick=()=>finish(false);
  f.onsubmit=e=>{e.preventDefault();finish(false);};
  if(!t)return;
  /* comments */
  el.redrawComments=()=>{const L=tkCms(t),tmOn=inTeam()&&!!tm();f.querySelector('[data-cmn]').textContent=L.length||'';
    f.querySelector('[data-cml]').innerHTML=L.map(c=>{const mine=!c.by||c.by===tmMe();return `<div class="tk-cm" data-c="${esc(c.id)}"><div class="meta"><b>${mine?word('You'):esc(c.name||word('Teammate'))}</b><span>${esc(cxAgo(c.at))}</span>${mine?`<button type="button" data-cd aria-label="${word('Delete comment')}">${I('x','sm')}</button>`:''}</div><p>${esc(c.text)}</p></div>`;}).join('')||`<p class="small muted">${tmOn?word('No comments yet. Your team sees what you add here.'):word('No comments yet. Keep notes about this task here.')}</p>`;
    f.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{const c=(t.comments||[]).find(x=>x.id===b.closest('[data-c]').dataset.c);if(!c||!confirm(word('Delete this comment?')))return;const at=c.at;Object.keys(c).forEach(k=>delete c[k]);Object.assign(c,{id:b.closest('[data-c]').dataset.c,del:true,at});t.updated=Date.now();tkSave();el.redrawComments();drawTasks();});};
  el.redrawComments();cm.value=tkCmDraft[t.id]||'';const size=()=>{cm.style.height='auto';cm.style.height=Math.min(200,cm.scrollHeight+2)+'px';};if(cm.value)size();cm.oninput=()=>{tkCmDraft[t.id]=cm.value;size();};
  f.querySelector('[data-addcm]').onclick=()=>{if(post()){tkSave();el.redrawComments();drawTasks();}else cm.focus();};
  const ar=f.querySelector('[data-arc]');if(ar)ar.onclick=()=>{store();post();tkClosePage();t.arch?tkRestore(t):tkArchive([t]);};
  el.querySelectorAll('.tk-li').forEach(li=>{const x=tkFind(li.dataset.id);li.querySelector('[data-done]').onclick=()=>{x.done=!x.done;x.updated=Date.now();if(!x.done)t.done=false;store();tkSave();drawTasks();tkSheet(t);};li.querySelector('[data-open]').onclick=()=>{store();tkSave();tkSheet(x);};});
  const ns=f.querySelector('[name=newsub]'),add=()=>{const s=ns.value.trim();if(!s)return;store();tkAdd({title:s},t.id);tkSave();drawTasks();tkSheet(t);setTimeout(()=>{const n=document.querySelector('.tkpage [name=newsub]');if(n)n.focus();},60);};
  if(ns){ns.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add();}};f.querySelector('[data-addsub]').onclick=add;}
  const sb=f.querySelector('[data-sub]');if(sb)sb.onclick=()=>{store();tkSave();tkSheet({parent:t.id});};
  const pj=f.querySelector('[data-post]');if(pj)pj.onclick=()=>{store();tkSave();tkClosePage();jobPost(t);};const hk=f.querySelector('[data-hook]');if(hk)hk.onclick=()=>{store();tkSave();hookFire('button',hookTask(t,'Task'));toast(word('Sent to your webhook'));};
  f.querySelector('[data-chat-new]').onclick=()=>{store();tkSave();tkClosePage();tkChat(t);};
  f.querySelectorAll('[data-chat]').forEach(b=>b.onclick=()=>{store();tkSave();tkClosePage();openChat(b.dataset.chat);});
  f.querySelector('[data-del]').onclick=()=>{const n=tkKids(t.id).length;if(!confirm(n?`Delete this task and its ${n} sub-tasks?`:'Delete this task?'))return;
    const gone=tkDel(t);tkSave();tkClosePage();drawTasks();undoBar(word('Task deleted'),()=>{S.tasks.push(...gone);tkSave();drawTasks();});if(p)tkSheet(p);};}

/* ---------- tasks and chat ---------- */
/* start a new chat that knows this task */
function tkChat(t){newChat();S.taskChat=t.id;tkBanner();q.value=t.parent?word('Help me finish this sub-task.'):word('Help me get this task done. What is the next step?');grow();q.focus();}
function tkBanner(){thread.querySelector('.tkban')?.remove();const t=S.taskChat&&tkFind(S.taskChat);if(!t)return;
  thread.insertAdjacentHTML('afterbegin',`<div class="tkban">${I('tasks','sm')}<span>${word('Chat about task')}: <b>${esc(t.title)}</b></span><button aria-label="Open task" data-o>${I('chevr','sm')}</button></div>`);
  thread.querySelector('.tkban [data-o]').onclick=()=>tkSheet(t);}
/* called when a chat is first saved */
function tkLinkChat(c){const t=S.taskChat&&tkFind(S.taskChat);if(!t||c.task)return;c.task=t.id;c.title=(word('Task')+': '+t.title).slice(0,80);t.chats=[...new Set([...(t.chats||[]),c.id])].slice(-20);tkSave();}
/* what the AI sees: the task this chat is about, and the open tasks (with ids, so it can mark them done) */
function tkContext(){const out=[],t=S.taskChat&&tkFind(S.taskChat);
  if(t){const p=t.parent&&tkFind(t.parent),k=tkKids(t.id);
    out.push('THIS CHAT IS ABOUT MY TASK (help me finish it)\n'+[`[${t.id}] ${t.title}${t.done?' (done)':''}`,t.project&&'Project: '+t.project,t.due&&'Due: '+t.due,p&&'Part of: '+p.title,t.desc&&'Description:\n'+t.desc.slice(0,6000),tkCms(t).length&&'Comments (oldest first):\n'+tkCms(t).slice(-15).map(c=>`- ${new Date(c.at).toLocaleDateString('en-US')}${inTeam()&&c.name?' '+c.name:''}: ${c.text.slice(0,800)}`).join('\n'),
      k.length&&'Sub-tasks:\n'+k.map(x=>`- [${x.done?'x':' '}] [${x.id}] ${x.title}${x.due?' (due '+x.due+')':''}`).join('\n')].filter(Boolean).join('\n'));}
  const open=tkLive().filter(x=>!x.done).sort((a,b)=>(a.project||'').localeCompare(b.project||'')||a.order-b.order).slice(0,25);
  if(open.length)out.push('MY OPEN TASKS (in my order)\n'+open.map(x=>{const k=tkKids(x.id);return `- [${x.id}] ${x.project?x.project+': ':''}${x.title}${x.due?' (due '+x.due+')':''}${k.length?` (${k.filter(y=>y.done).length}/${k.length} sub-tasks done)`:''}`;}).join('\n'));
  return out.join('\n\n');}
/* AI proposals: {"tasks":[{title,desc,project,due,subtasks}], "done_tasks":["id"]} — confirmed with one tap */
function tkPropsHTML(a){if(!a)return '';let h='';const T=Array.isArray(a.tasks)?a.tasks.filter(x=>x&&x.title).slice(0,30):[],Dn=Array.isArray(a.done_tasks)?a.done_tasks.map(id=>tkFind(String(id))).filter(t=>t&&!t.done):[];
  if(T.length){const into=S.taskChat&&tkFind(S.taskChat);const n=T.reduce((s,x)=>s+1+(Array.isArray(x.subtasks)?x.subtasks.length:0),0);
    h+=`<div class="tprop" data-k="add"><span class="k">${word('Add to Tasks?')}</span>${T.map(x=>`<b>${esc(tkStr(x.title,200))}</b>${Array.isArray(x.subtasks)&&x.subtasks.length?`<ul>${x.subtasks.slice(0,12).map(s=>`<li>${esc(tkStr(s&&s.title,200))}</li>`).join('')}${x.subtasks.length>12?`<li>+${x.subtasks.length-12}</li>`:''}</ul>`:''}`).join('')}
      <div class="row" style="margin-top:8px"><button class="btn pri sm" data-ok>${I('tasks','sm')}${word('Add')} ${n}</button>${into?`<button class="btn sm" data-into>${word('Add under this task')}</button>`:''}<button class="btn ghost sm" data-no>${word('No')}</button></div></div>`;}
  if(Dn.length)h+=`<div class="tprop" data-k="done"><span class="k">${word('Mark done?')}</span>${Dn.map(t=>`<b>${esc(t.title)}</b>`).join('')}<div class="row" style="margin-top:8px"><button class="btn pri sm" data-ok>${I('check','sm')}${word('Mark done')}</button><button class="btn ghost sm" data-no>${word('No')}</button></div></div>`;
  return h;}
function tkBindProps(el,a){el.querySelectorAll('.tprop').forEach(p=>{const fin=m=>{p.innerHTML=`<span class="small">${m}</span>`;};p.querySelector('[data-no]').onclick=()=>fin(word('Not added.'));
  if(p.dataset.k==='add'){const T=a.tasks.filter(x=>x&&x.title).slice(0,30);
    p.querySelector('[data-ok]').onclick=()=>{T.forEach(x=>tkAdd(x,null,'ai'));tkSave();drawTasks();fin(word('Added to Tasks.'));};
    const i=p.querySelector('[data-into]');if(i)i.onclick=()=>{const into=tkFind(S.taskChat);if(!into)return;T.forEach(x=>{tkAdd({title:x.title,desc:x.desc,due:x.due},into.id,'ai');(x.subtasks||[]).forEach(s=>s&&tkAdd(s,into.id,'ai'));});tkSave();drawTasks();fin(word('Added under this task.'));};}
  else p.querySelector('[data-ok]').onclick=()=>{(a.done_tasks||[]).map(id=>tkFind(String(id))).filter(Boolean).forEach(t=>{t.done=true;t.updated=Date.now();});tkSave();drawTasks();fin(word('Marked done.'));};});}
/* the Task button under an answer */
function tkFromAnswer(text,from){const clean=plain(text),items=tkListItems(text),into=S.taskChat&&tkFind(S.taskChat);
  tkSheet({title:(from||firstLine(clean)).slice(0,200),desc:clean},{subs:items,into,src:'chat'});}

/* the Tasks page controls */
$('tk-new').innerHTML=I('plus');$('tk-new').onclick=()=>tkSheet(null);
$('tk-file').onchange=tkImport;
$('tk-sort').onclick=()=>{localStorage.setItem(TKS,(localStorage.getItem(TKS)||'order')==='order'?'due':'order');drawTasks();};
$('tk-exp').onclick=tkExport;

/* a starting file for a task list: import it as is, or give it to an AI and ask it to fill in your own tasks */
function tkTemplate(){const data={app:'wadner-labs-tasks',version:1,
  how_to:'Fill in your own tasks, then import this file on the Tasks tab (Import). Tasks keep the order you write them in. "id" is optional: give each task a short unique id and importing an updated file changes those tasks instead of adding copies. "due" (YYYY-MM-DD) and "desc" are optional. Put "project" at the top for the whole file, or on any top-level task. A .md checklist works too: "## Project" headings, "- [ ] Task", indent two spaces for a sub-task, "- [x]" for done.',
  project:'My project',
  tasks:[{id:'example-1',title:'First task',desc:'What done looks like, links, notes.',due:'',subtasks:[{id:'example-1a',title:'First step'},{id:'example-1b',title:'Second step',desc:'Optional details.'}]},
    {id:'example-2',title:'A task in another project',project:'Another project',due:'2027-01-15',subtasks:[]}]};
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='wadner-labs-task-template.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
$('tk-tpl').onclick=tkTemplate;$('tk-tpl2').onclick=tkTemplate;$('tk-exp2').onclick=tkExport;$('tk-file2').onchange=tkImport;
$('tk-q').oninput=drawTasks;
