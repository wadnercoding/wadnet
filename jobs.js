/* Team jobs: a GitHub repo's issues as a paid job board.
   GitHub is the one shared record. A job is an open issue with the job label, which only people who run the repo can add.
   Claims, hand-ins and payments are short comments (/claim, /submit <pull request>, /release, /reopen, /paid 85), so anyone
   can use the board from the app or from github.com, and who did what is on the issue. Payment records and hand-outs count
   only when the repo's owner made them. The app never moves money. Everything read from GitHub is data and is escaped. */
'use strict';
const GH='https://api.github.com',JOBK='jobs',PRX=/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/;
let jb={list:[],me:'',admin:false,push:false,at:0},jobF='open',jobBusy=false,jobErr='';
const jobCf=()=>cx().jobs||{repo:'',label:'job',token:''};
const jobRepo=v=>{const m=String(v||'').trim().replace(/^https:\/\/github\.com\//i,'').replace(/\.git$|\/+$/g,'').match(/^([\w-]{1,39})\/([\w.-]{1,100})$/);return m&&!/^\.+$/.test(m[2])?m[1]+'/'+m[2]:'';};
const usd=n=>'$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(+n||0)?0:2,maximumFractionDigits:2});
async function gh(path,o={}){const c=o.cfg||jobCf(),h={accept:'application/vnd.github+json','x-github-api-version':'2022-11-28'};if(c.token)h.authorization='Bearer '+c.token;if(o.body)h['content-type']='application/json';
  const t=cxTimeout(25000);try{const r=await fetch(GH+path,{method:o.method||'GET',headers:h,body:o.body?JSON.stringify(o.body):undefined,signal:t.signal,cache:'no-store'});const j=await r.json().catch(()=>null);
    if(!r.ok){let m=(j&&j.message)||'HTTP '+r.status;if((r.status===403||r.status===429)&&r.headers.get('x-ratelimit-remaining')==='0')m=word('GitHub\'s hourly limit is used up. Add a token in Settings, or try again later.');
      else if(r.status===401)m=word('GitHub refused the token. It may have expired.');else if(r.status===404)m=word('GitHub can\'t find that repo. Check the name; a private repo needs a token.');else if(r.status===403)m=word('This token isn\'t allowed to do that.')+' ('+cxStr(m,120)+')';
      const e=new Error(m);e.status=r.status;throw e;}return j;}
  catch(e){if(e.name==='AbortError')throw new Error(word('GitHub took too long.'));if(e.name==='TypeError')throw new Error(word('No connection to GitHub.'));throw e;}finally{t.end();}}

/* ---------- reading a job from an issue ---------- */
const jobField=(b,k)=>{const m=b.match(new RegExp('^\\s*(?:[-*]\\s*)?\\**'+k+'\\**\\s*:\\**\\s*(.+)$','im'));return m?m[1].replace(/\*+/g,'').trim().slice(0,80):'';};
function jobParse(is,cs,owner){const b=String(is.body||'').replace(/\r/g,'').slice(0,30000),lb=(is.labels||[]).map(l=>typeof l==='string'?l:l.name||'');
  const f=(jobField(b,'Fee')||lb.find(l=>/^\$\s*\d/.test(l))||'').match(/\d[\d,]*(?:\.\d{1,2})?/),fee=f?+f[0].replace(/,/g,''):null;
  const steps=b.split('\n').map(l=>l.match(/^\s*(?:[-*]\s*\[[ xX]\]|\d+[.)])\s+(.+)$/)).filter(Boolean).map(m=>m[1].trim().slice(0,300)).slice(0,40);
  const desc=b.split('\n').filter(l=>!/^\s*(?:[-*]\s*\[[ xX]\]|\d+[.)])\s+/.test(l)&&!/^\s*(?:[-*]\s*)?\**(Fee|Time|Level|Area)\**\s*:/i.test(l)&&!/^\s*(-{3,}|#+\s*steps:?)\s*$/i.test(l)).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  const own=c=>c.author_association==='OWNER'||c.by.toLowerCase()===owner.toLowerCase();let paid=null;const req=new Map(),gave=new Set(),subs=new Map(); /* one hand-in per person, so nobody can replace someone else's */
  cs.forEach(c=>{const m=c.body.match(/^\s*\/(claim|release|submit|reopen|paid)\b[ \t]*(.*)$/im);if(!m)return;const k=m[1].toLowerCase(),v=m[2];
    if(k==='claim'){req.set(c.by,c.at);gave.delete(c.by);}
    else if(k==='release'){req.delete(c.by);gave.add(c.by);subs.delete(c.by);}
    else if(k==='submit'){const u=(v.match(PRX)||[])[0];if(u)subs.set(c.by,u);}
    else if(k==='reopen'&&own(c)){paid=null;subs.clear();req.clear();gave.clear();}
    else if(k==='paid'&&own(c)){const a=v.match(/\d[\d,]*(?:\.\d{1,2})?/);paid={amt:a?+a[0].replace(/,/g,''):fee,to:(v.match(/@([\w-]+)/)||[])[1]||'',at:c.at};}});
  const as=(is.assignees||[]).map(a=>a.login).filter(l=>!gave.has(l)).sort((a,z)=>(req.get(a)||'9')<(req.get(z)||'9')?-1:1),who=(paid&&paid.to)||as[0]||'',pr=subs.get(who)||'';
  const st=paid?'paid':is.state==='closed'?'closed':who?(pr?'review':'claimed'):req.size?'asked':'open';
  return {n:is.number,title:cxStr(is.title,200),desc:desc.slice(0,8000),steps,fee,time:jobField(b,'Time'),level:jobField(b,'Level'),area:jobField(b,'Area'),st,who,req:[...req.keys()].filter(x=>x!==who).slice(0,10),pr,paid,upd:is.updated_at};}
async function jobLoad(quiet){const c=jobCf();if(!c.repo||jobBusy)return;jobBusy=true;if(!quiet)jobErr='';drawJobs();
  try{const R='/repos/'+c.repo,[repo,me]=await Promise.all([gh(R),c.token?gh('/user'):null]);
    let is=[];for(let p=1;p<=5;p++){const x=await gh(`${R}/issues?state=all&labels=${encodeURIComponent(c.label||'job')}&per_page=100&page=${p}`);is.push(...x);if(x.length<100)break;}is=is.filter(i=>!i.pull_request);
    let cs=[];if(is.some(i=>i.comments))for(let p=1;p<=10;p++){const x=await gh(`${R}/issues/comments?sort=created&direction=desc&per_page=100&page=${p}`);cs.push(...x);if(x.length<100)break;}
    const by={};cs.reverse().forEach(x=>{const n=+String(x.issue_url||'').split('/').pop();(by[n]=by[n]||[]).push({by:(x.user&&x.user.login)||'ghost',author_association:x.author_association,body:String(x.body||'').slice(0,2000),at:x.created_at});});
    const owner=c.repo.split('/')[0];jb={repo:c.repo,list:is.map(i=>jobParse(i,by[i.number]||[],owner)),me:me?me.login:'',admin:!!(repo.permissions&&repo.permissions.admin),push:!!(repo.permissions&&repo.permissions.push),priv:!!repo.private,at:Date.now()};jobErr='';await DB.set(JOBK,jb);jobSyncTasks();}
  catch(e){jobErr=e.message;}finally{jobBusy=false;drawJobs();}}

/* ---------- actions ---------- */
const jobURL=j=>`https://github.com/${jb.repo}/issues/${j.n}`,jobSay=(j,b)=>gh(`/repos/${jb.repo}/issues/${j.n}/comments`,{method:'POST',body:{body:b}}),jobPatch=(j,b)=>gh(`/repos/${jb.repo}/issues/${j.n}`,{method:'PATCH',body:b});
/* without a token: copy the comment and open the job, so nobody has to make one */
function jobByHand(j,text){closeSheet();const el=cxSheet('Post this on the job','copy',`<p class="small">${word('Paste this as a comment on GitHub, then come back and refresh.')}</p><pre class="cx-pre" data-t></pre><p class="small muted">${word('You need a free GitHub account. To do this in one tap next time, add a token in Settings → Team jobs.')}</p>`,
  ()=>{navigator.clipboard&&navigator.clipboard.writeText(text).catch(()=>{});window.open(jobURL(j),'_blank','noopener');closeSheet();},{save:'Copy and open GitHub'});el.querySelector('[data-t]').textContent=text;}
async function jobDo(fn,ok){if(jobBusy)return;try{await fn();toast(word(ok));}catch(e){alert(e.message);}await jobLoad(true);const p=document.querySelector('.jobpage');if(p)jobOpen(+p.dataset.n);}
const jobEv=(ev,j,w,extra)=>hookFire(ev,{line:`${w}: ${j.title}${j.fee!=null?` (${usd(j.fee)})`:''}\n${jobURL(j)}`,text:j.desc,data:{job:{number:j.n,title:j.title,fee:j.fee,url:jobURL(j),...extra}}});
function jobClaim(j){if(!jb.me)return jobByHand(j,'/claim');if(!confirm(word('Claim this job? It posts a comment on GitHub as')+' '+jb.me+'.'))return;
  jobDo(async()=>{await jobSay(j,'/claim');if(jb.push)await gh(`/repos/${jb.repo}/issues/${j.n}/assignees`,{method:'POST',body:{assignees:[jb.me]}});jobEv('job_claimed',j,`${jb.me} claimed a job`,{by:jb.me});},'Claimed');}
function jobRelease(j){if(!jb.me)return jobByHand(j,'/release');if(!confirm(word('Give this job back so someone else can take it?')))return;
  jobDo(async()=>{await jobSay(j,'/release');if(jb.push&&j.who===jb.me)await gh(`/repos/${jb.repo}/issues/${j.n}/assignees`,{method:'DELETE',body:{assignees:[jb.me]}});},'Given back');}
function jobSubmit(j){cxSheet('Hand in this job','send',cxField('Pull request link','url','',{ph:'https://github.com/…/pull/12',mode:'url'}),f=>{const u=(f.url.value.match(PRX)||[])[0];if(!u)throw new Error(word('Paste the GitHub pull request link.'));closeSheetOnly();if(!jb.me)return jobByHand(j,'/submit '+u);
  return jobDo(async()=>{await jobSay(j,'/submit '+u);jobEv('job_submitted',j,`${jb.me} handed in a job`,{by:jb.me,pull_request:u});},'Handed in');},{save:'Hand in'});}
const closeSheetOnly=()=>document.querySelectorAll('.sheet-wrap').forEach(s=>s.remove());
function jobGive(j,to){if(!confirm(`${word('Give this job to')} ${to}?`))return;jobDo(async()=>{await jobPatch(j,{assignees:[to]});await jobSay(j,`@${to} this job is yours. When the work is ready, hand in the pull request link.`);jobEv('job_assigned',j,`${to} has the job`,{by:to});},'Done');}
function jobReopen(j){if(!confirm(word('Open this job again for everyone? The current claim and hand-in are cleared.')))return;jobDo(async()=>{await jobSay(j,'/reopen');await jobPatch(j,{assignees:[],state:'open'});},'Open again');}
/* a record only: pay first, then note it here */
function jobPay(j){cxSheet('Record a payment','check',`<p class="small">${word('This only records the payment and closes the job. It does not send money: pay first, with the service you use.')}</p>`+cxField('Amount paid ($)','amt',j.fee==null?'':String(j.fee),{mode:'decimal',max:12})+`<p class="small muted">${esc(word('To'))}: <b>${esc(j.who)}</b>${jb.priv?'':'<br>'+word('This repo is public, so anyone can see the amount.')}</p>`,
  f=>{const a=+f.amt.value.replace(/[$,\s]/g,'');if(!(a>0&&a<1e6))throw new Error(word('Enter the amount you paid.'));closeSheetOnly();return jobDo(async()=>{await jobSay(j,`/paid ${a} @${j.who}`);await jobPatch(j,{state:'closed',state_reason:'completed'});jobEv('job_paid',{...j,fee:a},`Paid ${j.who}`,{by:j.who});},'Recorded');},{save:'I paid it: record it'});}
function jobPost(t){const k=t?tkKids(t.id):[];cxSheet('Post a job','plus',cxField('Title','title',t&&t.title,{max:200,prose:true})+`<div class="dt2">${cxField('Fee ($)','fee','',{mode:'decimal',ph:'85',max:12})}${cxField('Time','time','',{ph:'3–4 hours',max:60,prose:true})}</div><div class="dt2">${cxField('Level','level','',{ph:'Intermediate',max:40,prose:true})}${cxField('Area','area',t&&t.project,{ph:'Website',max:60,prose:true})}</div>`
  +cxField('What done looks like','desc',t&&t.desc,{area:1,h:100,max:8000,prose:true})+cxField('Steps, one per line','steps',k.map(x=>x.title).join('\n'),{area:1,h:90,max:6000,prose:true})
  +`<p class="small ${jb.priv?'muted':''}">${jb.priv?word('Your team sees this on GitHub.'):`<b>${word('This repo is public: anyone can read this job.')}</b> `+word('Leave out customer data, keys and anything private.')}</p>`,
  f=>{const title=cxStr(f.title.value,200),fee=+f.fee.value.replace(/[$,\s]/g,'');if(!title)throw new Error(word('Give the job a title.'));if(!(fee>0))throw new Error(word('Set the fee, so people know what it pays.'));const one=(k,v)=>v.trim()?`${k}: ${cxStr(v,60)}`:'';
    const steps=f.steps.value.split('\n').map(s=>s.trim()).filter(Boolean),body=[f.desc.value.trim(),steps.length?'### Steps\n'+steps.map(s=>'- [ ] '+s).join('\n'):'','---\n'+[`Fee: $${fee}`,one('Time',f.time.value),one('Level',f.level.value),one('Area',f.area.value)].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
    closeSheetOnly();return jobDo(async()=>{const r=await gh(`/repos/${jb.repo}/issues`,{method:'POST',body:{title,body,labels:[jobCf().label||'job']}});if(t){t.key=`gh:${jb.repo}#${r.number}`;tkSave();}jobEv('job_posted',{n:r.number,title,fee,desc:f.desc.value},'New job',{});},'Job posted');},{save:'Post the job'});}

/* a job as one of my own tasks; a later refresh updates it instead of adding a copy */
const jobTask=j=>SP.team.tasks.find(t=>t.key===`gh:${jb.repo}#${j.n}`);
function jobAddTask(j){if(jobTask(j)){tkSheet(jobTask(j));return;}tkAdd({key:`gh:${jb.repo}#${j.n}`,title:j.title,project:j.area||jb.repo.split('/')[1],desc:[j.desc,j.fee!=null&&'Fee: '+usd(j.fee),jobURL(j)].filter(Boolean).join('\n\n'),subtasks:j.steps.map((s,i)=>({key:`gh:${jb.repo}#${j.n}:${i}`,title:s}))},null,'github');tkSave();drawTasks();drawJobs();toast(word('Added to Tasks'));}
/* works on the Team list even if you switched to Personal while the board was loading */
function jobSyncTasks(){let n=0;jb.list.forEach(j=>{const t=jobTask(j);if(t&&!t.done&&(j.st==='paid'||j.st==='closed')){t.done=true;t.updated=Date.now();n++;}});if(n){if(inTeam()){tkSave();drawTasks();}else{DB.set('team:tasks',SP.team.tasks);tmTouch();}}if(inTeam())buildDocs();}

/* ---------- the board ---------- */
const JST={open:'Available',asked:'Claim waiting',claimed:'Claimed',review:'In review',paid:'Paid',closed:'Closed'};
function jobActs(j){const me=jb.me,A=[],mine=!!me&&j.who===me,b=(k,l,p,x)=>`<button type="button" class="btn sm${p?' pri':''}" data-j="${k}"${x?` data-x="${esc(x)}"`:''}>${esc(l)}</button>`;
  if(['paid','closed'].includes(j.st)){if(jb.admin)A.push(b('reopen',word('Reopen')));}
  else{if(jb.admin){j.req.forEach(r=>A.push(b('give',word('Give to')+' '+r,!j.who,r)));if(j.st==='review'||j.st==='claimed')A.push(b('pay',word('Record payment'),j.st==='review'));if(j.who||j.req.length)A.push(b('reopen',word(j.who?'Reopen':'Clear claims')));}
    if(!jb.admin&&(j.st==='open'||j.st==='asked')&&!(me&&j.req.includes(me)))A.push(b('claim',word('Claim'),true));
    if(mine||(!me&&j.st==='claimed'))A.push(b('submit',word('Hand in'),mine));if(mine||(me&&j.req.includes(me)))A.push(b('release',word('Give back')));}
  A.push(b('task',jobTask(j)?word('Open my task'):word('Add to tasks')));return A.join('');}
function jobBind(el,j){el.querySelectorAll('[data-j]').forEach(b=>b.onclick=e=>{e.stopPropagation();({claim:()=>jobClaim(j),release:()=>jobRelease(j),submit:()=>jobSubmit(j),give:()=>jobGive(j,b.dataset.x),pay:()=>jobPay(j),reopen:()=>jobReopen(j),task:()=>{if(jobTask(j))jobClosePage();jobAddTask(j);}})[b.dataset.j]();});}
const jobWho=j=>j.st==='asked'?j.req.join(', '):j.who;
const jobMeta=j=>`<span class="jb-st s-${j.st}">${word(JST[j.st])}</span>${jobWho(j)?`<span>${esc(jobWho(j))}</span>`:''}${[j.time,j.level].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}`;
function drawJobs(){const box=$('jobs');if(!box)return;const c=jobCf();$('tk-jobs').hidden=!inTeam();$('tk-team-h').hidden=!inTeam();if(!inTeam())return;
  if(!c.repo){box.innerHTML=`<p class="small muted" style="margin:0 0 10px">${word('Connect a GitHub repo. Its jobs show up here for everyone who connects the same repo, with the fee and who has each one.')}</p><button type="button" class="btn pri" data-c>${I('plus','sm')}${word('Connect a repo')}</button>`;box.querySelector('[data-c]').onclick=()=>jobSetup();return;}
  const L=jb.repo===c.repo?jb.list:[],me=jb.me,sum=(f)=>L.filter(f).reduce((a,j)=>a+((j.paid?j.paid.amt:j.fee)||0),0);
  const F={open:j=>j.st==='open'||j.st==='asked',work:j=>j.st==='claimed'||j.st==='review',paid:j=>j.st==='paid'||j.st==='closed'},FN={open:'Available',work:'In progress',paid:'Done'};
  const tot=jb.admin?[[usd(sum(j=>j.st==='review')),'waiting for your review'],[usd(sum(j=>j.st==='claimed')),'being worked on'],[usd(sum(j=>j.st==='paid')),'paid']]:me?[[usd(sum(j=>F.work(j)&&j.who===me)),'in progress for you'],[usd(sum(j=>j.st==='paid'&&j.who===me)),'paid to you']]:[];
  box.innerHTML=`<div class="jb-top"><span class="small muted">${esc(c.repo)}${jb.at&&L===jb.list?' · '+esc(cxAgo(jb.at)):''}</span><span class="spacer"></span><button type="button" class="btn sm" data-r ${jobBusy?'disabled':''}>${jobBusy?word('Loading…'):word('Refresh')}</button>${jb.admin?`<button type="button" class="btn sm pri" data-new>${I('plus','sm')}${word('Post a job')}</button>`:''}</div>
    ${jobErr?`<p class="small" style="color:var(--bad)" role="alert">${esc(jobErr)}</p>`:''}${tot.length?`<div class="jb-tot">${tot.map(([v,l])=>`<div><b>${v}</b><small>${word(l)}</small></div>`).join('')}</div>`:''}
    <div class="chips">${Object.keys(F).map(k=>`<button type="button" class="chip${jobF===k?' on':''}" data-f="${k}">${word(FN[k])} <span class="cnt">${L.filter(F[k]).length}</span></button>`).join('')}</div>
    ${L.filter(F[jobF]).sort((a,b)=>jobF==='open'?b.n-a.n:(b.st==='review')-(a.st==='review')||String(b.upd).localeCompare(String(a.upd))).map(j=>`<div class="item jb" data-n="${j.n}"><button type="button" class="jb-o" data-open><span class="jb-h"><b>${esc(j.title)}</b><span class="jb-fee">${j.fee==null?word('Fee not set'):usd(j.paid?j.paid.amt:j.fee)}</span></span>${j.area?`<small>${esc(j.area)}</small>`:''}<span class="jb-m">${jobMeta(j)}</span></button><div class="jb-a">${jobActs(j)}</div></div>`).join('')||`<p class="empty">${jobBusy?word('Loading…'):word('Nothing here right now.')}</p>`}
    ${jb.admin&&jobF==='paid'&&L.some(j=>j.st==='paid')?`<button type="button" class="btn" data-csv>${I('save','sm')}${word('Export payments (.csv)')}</button>`:''}`;
  box.querySelector('[data-r]').onclick=()=>jobLoad();const nw=box.querySelector('[data-new]');if(nw)nw.onclick=()=>jobPost();const cs=box.querySelector('[data-csv]');if(cs)cs.onclick=jobCSV;
  box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{jobF=b.dataset.f;drawJobs();});
  box.querySelectorAll('.jb').forEach(el=>{const j=L.find(x=>x.n===+el.dataset.n);el.querySelector('[data-open]').onclick=()=>jobOpen(j.n);jobBind(el,j);});}
function jobClosePage(){document.querySelectorAll('.jobpage').forEach(p=>p.remove());if(!document.querySelector('.npage:not([hidden])'))document.body.classList.remove('npage-on');}
function jobOpen(n){const was=document.querySelector('.jobpage');jobClosePage();const j=jb.list.find(x=>x.n===n);if(!j)return;const el=document.createElement('div');el.className='npage jobpage'+(was?' in':'');el.dataset.n=n;el.setAttribute('role','dialog');el.setAttribute('aria-label',word('Job'));
  el.innerHTML=`<div class="np-top"><button class="np-back" type="button" data-back>${I('chevl','sm')}<span>${word('Jobs')}</span></button><span class="sp"></span><a class="btn sm" href="${esc(jobURL(j))}" target="_blank" rel="noopener noreferrer">GitHub</a></div>
    <div class="np-body"><div class="tk-kind">${esc(j.area||word('Job'))} · #${j.n}</div><h2 class="jb-t">${esc(j.title)}</h2><div class="jb-big">${j.fee==null?word('Fee not set'):usd(j.paid?j.paid.amt:j.fee)}</div><div class="jb-m">${jobMeta(j)}</div>
    <div class="md" style="margin-top:12px">${md(j.desc||'')}</div>${j.steps.length?`<h3 class="jb-s">${word('Steps')}</h3><ol class="jb-steps">${j.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}
    ${j.pr?`<p><a href="${esc(j.pr)}" target="_blank" rel="noopener noreferrer">${word('Open the pull request')}</a></p>`:''}<div class="jb-a">${jobActs(j)}</div></div>`;
  document.body.appendChild(el);document.body.classList.add('npage-on');requestAnimationFrame(()=>el.classList.add('in'));el.querySelector('[data-back]').onclick=jobClosePage;jobBind(el,j);}
function jobCSV(){const q=v=>{let s=String(v??'');if(/^[=+\-@\t]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const rows=[['Date','Paid to','Amount','Job','Issue','Pull request'],...jb.list.filter(j=>j.st==='paid').sort((a,b)=>a.paid.at<b.paid.at?-1:1).map(j=>[String(j.paid.at).slice(0,10),j.who,j.paid.amt,j.title,jobURL(j),j.pr])];
  const u=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download='job-payments.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}

/* ---------- connect a repo, and share it with the team ---------- */
function jobSetup(pre){const c=jobCf(),r=typeof pre==='string'?pre:c.repo;cxSheet('Team jobs (GitHub)','tasks',cxField('Repo (owner/name)','repo',r,{ph:'your-name/your-jobs',max:200})+cxField('Label that marks a job','label',c.label||'job',{max:50})
  +cxField('GitHub token (optional)','token',c.token,{type:'password',ph:'Only for one-tap buttons and private repos',max:300})+(c.token?cxCheck('Remove the saved token','notok',false):'<input type="checkbox" name="notok" hidden>')
  +`<details class="small muted"><summary>${word('Which token do I need?')}</summary><p>${word('None, to see jobs in a public repo: Claim copies the comment and opens GitHub for you.')}</p><p>${word('If you own the repo: a fine-grained token for that repo only, with Issues set to Read and write.')}</p><p>${word('If you are on the team: GitHub only accepts a classic token here (public_repo). That token can write to every public repo you can, so most people should skip it.')}</p></details>`,
  async(f,say)=>{const repo=jobRepo(f.repo.value),label=cxStr(f.label.value,50)||'job';if(!repo)throw new Error(word('Write the repo as owner/name.'));const token=cxStr(f.token.value,300)||(f.notok.checked||(c.repo&&repo!==c.repo)?'':c.token);
    say(word('Checking…'));await gh('/repos/'+repo,{cfg:{token}});cx().jobs={repo,label,token};await cxSave();jb={list:[],me:'',admin:false,push:false,at:0};closeSheet();cxDraw();jobBox();setSpace('team');go('tasks');status();toast(word('Connected'));});}
const jobLink=()=>`${location.origin}${location.pathname}?jobs=${encodeURIComponent(jobCf().repo)}`;
function jobBox(){const b=$('cx-jobs-box');if(!b)return;const c=jobCf();b.innerHTML=c.repo?`<div class="item"><div class="h"><b>${esc(c.repo)}</b></div><div class="meta">${c.token?word('Token saved'):word('No token: view and copy')} · ${word('label')} “${esc(c.label)}”</div><div class="acts"><button type="button" data-e>${I('edit','sm')}${word('Edit')}</button><button type="button" data-l>${I('link','sm')}${word('Copy team link')}</button><button type="button" class="danger" data-d>${I('trash','sm')}${word('Disconnect')}</button></div></div>`
    :`<button type="button" class="btn pri" data-e>${I('plus','sm')}${word('Connect a repo')}</button>`;
  b.querySelector('[data-e]').onclick=()=>jobSetup();if(!c.repo)return;
  b.querySelector('[data-l]').onclick=()=>navigator.clipboard.writeText(jobLink()).then(()=>toast(word('Link copied. It holds the repo name only, never your token.'),3500));
  b.querySelector('[data-d]').onclick=async()=>{if(!confirm(word('Disconnect this repo and remove its token? Nothing changes on GitHub.')))return;cx().jobs=null;jb={list:[],me:'',admin:false,push:false,at:0};await cxSave();await DB.set(JOBK,null);cxDraw();jobBox();drawJobs();status();};}
/* a team link opens the setup with the repo filled in; nothing connects until the person taps Save */
async function jobStart(){const v=await DB.get(JOBK);if(v&&v.repo===jobCf().repo)jb=v;jobBox();const r=jobRepo(new URLSearchParams(location.search).get('jobs')||'');if(!r)return;history.replaceState(null,'',location.pathname);
  if(r===jobCf().repo){setSpace('team');go('tasks');}else jobSetup(r);}
/* opening the board refreshes it, at most once a minute (GitHub allows 60 reads an hour without a token) */
function jobFresh(){if(inTeam()&&!offline()&&jobCf().repo&&(jb.repo!==jobCf().repo||Date.now()-jb.at>60000))jobLoad(true);}
$('tk-jobs').ontoggle=()=>localStorage.setItem('wadnet.jobsopen',$('tk-jobs').open?'1':'0');$('tk-jobs').open=localStorage.getItem('wadnet.jobsopen')!=='0';
