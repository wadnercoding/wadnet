/* Wadner Labs team sharing: Team notes, tasks (with comments) and reminders shared between phones through your own Supabase
   project. Only this file sends items to it, and it reads SP.team only: nothing personal can get in here.
   Chats, files attached to notes, pins, AI keys and settings stay on the phone.
   The database hands out nothing directly. Every call goes through a function that first checks you are a member.
   Changes are merged field by field against the last shared copy, so two people can edit the same item. */
'use strict';
const TMB='team:base',TM_PRE='wlteam1:';
const tm=()=>cx().team||null,tmMe=()=>(tm()||{}).uid||'',tmOwner=()=>(tm()||{}).role==='owner';
let tmBase=null,tmAgain=false,tmTimer=0,tmRef=null;

/* ---------- what a shared item may hold; everything from other phones is cut to size and type ---------- */
const tmS=(v,n)=>{const s=String(v??'').replace(/\u0000/g,'').slice(0,n);return s.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'');} /* no half emoji: the database refuses them */,tmId=v=>/^[\w-]{1,60}$/.test(String(v))?String(v):'';
const tmComments=l=>(Array.isArray(l)?l:[]).filter(c=>c&&tmId(c.id)).map(c=>c.del?{id:tmId(c.id),del:true,at:+c.at||0}:{id:tmId(c.id),by:tmS(c.by,40),name:tmS(c.name,40),text:tmS(c.text,4000),at:+c.at||0}).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1)).slice(-300);
const TMK={
  note:{list:'notes',clean:n=>({title:tmS(n.title,200)||'Untitled',text:tmS(n.text,200000),tags:(Array.isArray(n.tags)?n.tags:[]).slice(0,20).map(t=>tmS(t,40)),created:+n.created||0,updated:+n.updated||0}),fresh:()=>({atts:[]}),long:'text'},
  rem:{list:'rems',clean:r=>({title:tmS(r.title,200),date:okDate(r.date)?r.date:today(),time:okTime(r.time)?r.time:'09:00',note:tmS(r.note,5000),pri:remPri(r.pri),flag:FLAGS.includes(r.flag)?r.flag:'',done:!!r.done,repeat:r.repeat==='weekly'?'weekly':'',created:+r.created||0}),fresh:()=>({})},
  task:{list:'tasks',clean:t=>({key:tmS(t.key,120),title:tmS(t.title,200)||'Untitled task',desc:tmS(t.desc,20000),project:tmS(t.project,60),parent:tmId(t.parent??'')||null,order:+t.order||0,due:okDate(t.due)?t.due:'',done:!!t.done,arch:+t.arch||0,comments:tmComments(t.comments),src:tmS(t.src,10),created:+t.created||0,updated:+t.updated||0}),fresh:()=>({chats:[]}),long:'desc'}};
const tmEq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* l: this phone, b: the last shared copy, r: the newest shared copy. What only one side changed wins; if both changed it, this phone's
   newest edit stays and any longer text from the other side is kept too (other), so nobody's writing disappears */
function tmMerge(kind,l,b,r){const out={},K=TMK[kind];let other='';
  if(!b)b=(l.updated||0)>(r.updated||0)?r:l; /* never shared from here before: the newer one wins */
  for(const f of Object.keys(r)){if(f==='comments'){const m=new Map();[...r.comments,...l.comments].forEach(c=>{const w=m.get(c.id);if(!w||c.del)m.set(c.id,c);});out.comments=tmComments([...m.values()]);}
    else if(f==='updated')out.updated=Math.max(l.updated,r.updated);
    else if(tmEq(l[f],b[f]))out[f]=r[f];
    else{out[f]=l[f];if(f===K.long&&!tmEq(r[f],b[f])&&!tmEq(r[f],l[f])&&r[f].trim())other=r[f];}}
  return {out,other};}

/* ---------- talking to Supabase ---------- */
async function tmHTTP(c,path,body,token){const t=cxTimeout(25000);try{const h={'content-type':'application/json',apikey:c.key};if(token)h.authorization='Bearer '+token;
    const r=await fetch(cxURL(c.url).origin+path,{method:'POST',headers:h,body:JSON.stringify(body||{}),signal:t.signal,cache:'no-store'});const x=await r.text();let j=null;try{j=x?JSON.parse(x):null;}catch(e){}
    if(!r.ok){const e=new Error(cxStr((j&&(j.message||j.msg||j.error_description||j.error))||'HTTP '+r.status,300));e.status=r.status;e.code=j&&(j.error_code||j.code);throw e;}return j;}
  catch(e){if(e.name==='AbortError')throw new Error(word('The server took too long.'));throw cxNet(e);}finally{t.end();}}
const tmSess=j=>{if(!j||!j.access_token||!j.refresh_token)throw new Error(word('Supabase did not sign this phone in.'));return {at:j.access_token,rt:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000,uid:(j.user&&j.user.id)||''};};
async function tmSignIn(c){try{return tmSess(await tmHTTP(c,'/auth/v1/signup',{data:{}}));}catch(e){if(e.code==='anonymous_provider_disabled'||/anonymous/i.test(e.message))throw new Error(word('In Supabase, turn on "Allow anonymous sign-ins" under Authentication, Sign In / Providers. Then try again.'));throw e;}}
/* one refresh at a time: each refresh token works once */
async function tmToken(c,force){if(!force&&c.exp-Date.now()>60000)return c.at;
  if(!tmRef)tmRef=(async()=>{try{const s=tmSess(await tmHTTP(c,'/auth/v1/token?grant_type=refresh_token',{refresh_token:c.rt}));Object.assign(c,{at:s.at,rt:s.rt,exp:s.exp});if(tm()===c)await cxSave();return c.at;}
    catch(e){if(e.status===400||e.status===401||e.status===403){c.out=true;e.message=word('This phone is no longer signed in to the team. Ask for a new invite.');}throw e;}finally{tmRef=null;}})();
  return tmRef;}
async function tmRPC(c,fn,args){const go=async f=>tmHTTP(c,'/rest/v1/rpc/'+fn,args,await tmToken(c,f));
  try{return await go(false);}catch(e){if(e.status===401)return go(true);if(e.status===404||e.code==='PGRST202')throw new Error(word('The team database is not set up yet. Run the setup SQL first.'));if(/WL_NOT_MEMBER/.test(e.message)){c.out=true;throw new Error(word('You are not in this team anymore. Ask for a new invite.'));}
    if(/WL_BAD_INVITE/.test(e.message))throw new Error(word('That invite was used already or has expired. Ask for a new one.'));throw e;}}

/* ---------- sync ---------- */
const tmOpen=()=>inTeam()&&(!$('note-page').hidden||!!document.querySelector('.sheet-wrap')); /* don't change a note or a reminder under someone's fingers */
function tmTouch(ms=1200){if(!tm()||tm().out)return;clearTimeout(tmTimer);tmTimer=setTimeout(()=>tmSync().catch(()=>{}),ms);}
async function tmLoad(){tmBase=(await DB.get(TMB))||{since:0,k:{}};}
function tmLocal(){const c=tm();SP.team.tasks.forEach(t=>(t.comments||[]).forEach(x=>{if(!x.del&&!x.by){x.by=c.uid;x.name=c.name;}}));
  const m=new Map();for(const [kind,K] of Object.entries(TMK))SP.team[K.list].forEach(x=>{if(tmId(x.id))m.set(kind+':'+x.id,{x,kind,d:K.clean(x)});});return m;}
/* what changed here since the last shared copy */
function tmDirty(L){const out=[];for(const [k,v] of L){const b=tmBase.k[k];if(!b||b.d===null||!tmEq(b.d,v.d))out.push({kind:v.kind,id:v.x.id,base:b?b.r:0,data:v.d});}
  for(const [k,b] of Object.entries(tmBase.k))if(b.d!==null&&!L.has(k)){const i=k.indexOf(':');out.push({kind:k.slice(0,i),id:k.slice(i+1),base:b.r,deleted:true});}return out;}
function tmApply(items){let n=0;const c=tm();for(const it of items){const K=TMK[it.kind],id=tmId(it.id);if(!K||!id)continue;const k=it.kind+':'+id,b=tmBase.k[k],list=SP.team[K.list],i=list.findIndex(x=>x.id===id),x=list[i];
    if(it.deleted){if(x&&(!b||b.d===null||tmEq(K.clean(x),b.d))){list.splice(i,1);n++;}tmBase.k[k]={r:+it.rev,d:null};continue;}
    const r=K.clean(it.data||{}),was=b&&b.d?b.d:null;
    if(!x){if(!(was&&tmEq(was,r))){list.push({id,...K.fresh(),...r});n++;}} /* deleted here, but someone changed it since: bring it back */
    else{const l=K.clean(x),{out,other}=tmMerge(it.kind,l,was,r);if(!tmEq(l,out)){Object.assign(x,out);n++;}
      if(other&&was){if(it.kind==='note')SP.team.notes.push({id:uid(),atts:[],title:tmS(r.title,180)+' ('+word('other version')+')',text:other,tags:r.tags,created:Date.now(),updated:Date.now()});
        else (x.comments=x.comments||[]).push({id:uid(),by:c.uid,name:c.name,text:tmS(word('Someone else changed the description at the same time. Their version')+':\n'+other,4000),at:Date.now()});n++;}}
    tmBase.k[k]={r:+it.rev,d:r};}
  const ids=new Set(SP.team.tasks.map(t=>t.id));SP.team.tasks.forEach(t=>{if(t.parent&&!ids.has(t.parent)){t.parent=null;n++;}});return n;}
async function tmStore(){for(const k of ['notes','rems','tasks'])await DB.set('team:'+k,SP.team[k]);await DB.set(TMB,tmBase);}
let tmRun=null;
/* one at a time: asking again while it runs waits for it, then runs once more for anything newer */
function tmSync(){if(tmRun){tmAgain=true;return tmRun;}tmRun=(async()=>{try{do{tmAgain=false;await tmOnce();}while(tmAgain);}finally{tmRun=null;}})();return tmRun;}
async function tmOnce(){const c=tm();if(!c||c.out||offline())return;if(tmOpen()){tmTouch(5000);return;}
  let n=0;try{if(!tmBase)await tmLoad();
    for(let round=0;round<30;round++){const all=tmDirty(tmLocal()),gone=all.filter(x=>x.deleted).length;
      /* a lot missing at once is more likely a problem on this phone than a clean-up */
      if(gone>10&&!confirm(gone+' '+word('team items are missing on this phone. Delete them for the whole team? Cancel brings them back.'))){tmBase={since:0,k:{}};continue;}
      const send=all.slice(0,100),r=await tmRPC(c,'wl_sync',{p_since:tmBase.since,p_items:send});if(tm()!==c)return;
      const bad=new Set((r.conflicts||[]).map(String));send.forEach(x=>{const k=x.kind+':'+x.id;if(!bad.has(k)&&!x.deleted)tmBase.k[k]={r:x.base,d:x.data};});
      if(tmOpen()){tmTouch(5000);tmBase=null;return;} /* a note was opened while we waited: start again later from the saved copy */
      n+=tmApply(r.items||[]);tmBase.since=+r.since||tmBase.since;c.role=r.role==='owner'?'owner':'member';c.name=tmS(r.name,40)||c.name;c.people=(r.people||[]).slice(0,200).map(p=>({id:tmS(p.id,40),name:tmS(p.name,40),role:p.role==='owner'?'owner':'member'}));
      await tmStore();if(!r.more&&!tmDirty(tmLocal()).length)break;}
    c.last=Date.now();delete c.err;}
  catch(e){c.err=cxStr(e.message,200);throw e;}
  finally{if(tm()===c)await cxSave();tmBox();drawSpace();if(n)tmDraw();}}
/* show what arrived, without closing an open task */
function tmDraw(){if(!inTeam())return;hookSeen=null;hookTasks();buildDocs();badge();tkBadge();drawNotes();drawRems();drawDue();drawTasks();drawDrawer();const p=document.querySelector('.tkpage');if(p&&p.redrawComments)p.redrawComments();}
const tmFresh=()=>{if(tm()&&inTeam()&&document.visibilityState==='visible'&&!offline())tmSync().catch(()=>{});};
setInterval(tmFresh,15000);addEventListener('online',tmFresh);document.addEventListener('visibilitychange',tmFresh);
async function tmStart(){tmBox();if(tm()){await tmLoad();tmSync().catch(()=>{});}}

/* ---------- connect, invite, leave ---------- */
const tmCode=()=>[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');
const tmHeld=()=>SP.team.notes.length+SP.team.rems.length+SP.team.tasks.length;
const tmShareNote=()=>{const n=tmHeld();return n?`<p class="small"><b>${n} ${word('items are already in Team on this phone. They will be shared too.')}</b> ${word('Move or delete anything you don\'t want your team to see first.')}</p>`:'';};
async function tmJoin(c,code,name){const s=c.s||(c.s=await tmSignIn(c)),t={url:c.url,key:c.key,at:s.at,rt:s.rt,exp:s.exp,uid:s.uid,name,role:'member',people:[]};const r=await tmRPC(t,'wl_join',{p_code:code,p_name:name});t.role=r&&r.role==='owner'?'owner':'member';
  cx().team=t;tmBase={since:0,k:{}};await DB.set(TMB,tmBase);await cxSave();closeSheet();tmBox();setSpace('team');drawSpace();status();toast(word('Connected. Syncing…'));tmSync().then(()=>toast(word('Your team is in sync')),e=>toast(e.message,5000));}
let tmSetupCode='';
function tmSetup(){const code=tmSetupCode||(tmSetupCode=tmCode()),keep={};
  const el=cxSheet('Share with your team (Supabase)','users',`<ol class="small tm-steps"><li>${word('Make a new project at supabase.com. Use a separate one, not a project your other apps use.')}</li><li>${word('In Authentication, Sign In / Providers, turn on "Allow anonymous sign-ins". Your teammates then need no account or password, only your invite.')}</li><li>${word('Copy the setup SQL, paste it in the SQL Editor and tap Run.')} <button type="button" class="btn sm" data-sql>${I('copy','sm')}${word('Copy setup SQL')}</button></li><li>${word('Copy the project URL and the publishable key into the boxes below.')}</li></ol>`
    +cxField('Project URL','url','',{ph:'https://yourproject.supabase.co',mode:'url'})+cxField('Publishable key','key','',{ph:'sb_publishable_…',max:4000})+cxField('Your name, as your team sees it','name','',{max:40,prose:true})+tmShareNote()
    +`<p class="small muted">${word('Shared: Team notes, tasks, comments and reminders. Not shared: anything in Personal, chats, attached files and your AI keys.')}</p>`,
    async(f,say)=>{const url=cxURL(f.url.value).origin,key=cxStr(f.key.value,4000),name=cxStr(f.name.value,40);if(!key)throw new Error(word('Paste the publishable key.'));if(!memKeyOk(key))throw new Error(word('That is a secret key. Use the publishable key (sb_publishable_…): secret keys don\'t work in a browser and should never be on a phone.'));if(!name)throw new Error(word('Add your name.'));
      if(keep.url!==url||keep.key!==key)Object.assign(keep,{url,key,s:null});say(word('Connecting…'));await tmJoin(keep,code,name);tmSetupCode='';},{save:'Connect'});
  el.querySelector('[data-sql]').onclick=async()=>{const say=t=>el.querySelector('[data-st]').textContent=t;try{await navigator.clipboard.writeText(tmSQL(await cxHex(code)));say(word('Copied. Run it in Supabase, then come back and connect. It works for 7 days.'));}catch(e){say(e.message);}};}
const tmPack=o=>TM_PRE+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function tmUnpack(s){const m=String(s).match(/wlteam1:([\w-]+)/);if(!m)throw new Error(word('That is not an invite. Paste the whole message you were sent.'));let j;try{j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));}catch(e){throw new Error(word('That invite is incomplete. Copy it again.'));}
  const o={url:cxURL(j.u).origin,key:cxStr(j.k,4000),code:cxStr(j.c,100)};if(!o.key||!o.code||!memKeyOk(o.key))throw new Error(word('That invite is incomplete. Copy it again.'));return o;}
function tmJoinSheet(){const keep={};cxSheet('Join a team','users',cxField('Invite','inv','',{area:1,h:80,max:6000,ph:'Paste the message you were sent'})+cxField('Your name, as your team sees it','name','',{max:40,prose:true})+tmShareNote()
  +`<p class="small muted">${word('Your team sees Team notes, tasks, comments and reminders. It never sees anything in Personal, your chats or your AI keys.')}</p>`,
  async(f,say)=>{const o=tmUnpack(f.inv.value),name=cxStr(f.name.value,40);if(!name)throw new Error(word('Add your name.'));if(!keep.s||keep.url!==o.url||keep.key!==o.key)Object.assign(keep,{url:o.url,key:o.key,s:null});say(word('Connecting…'));await tmJoin(keep,o.code,name);},{save:'Join'});}
async function tmInvite(){const c=tm(),code=tmCode();try{await tmRPC(c,'wl_invite',{p_hash:await cxHex(code)});}catch(e){alert(e.message);return;}
  const text=`${word('Join my team in Wadner Labs')}\n1. ${word('Open')} ${location.origin}${location.pathname}\n2. ${word('Go to Settings, Team sharing, Join with an invite')}\n3. ${word('Paste this whole message')}\n\n${tmPack({u:c.url,k:c.key,c:code})}`;
  const el=cxSheet('Invite one person','send',`<p class="small">${word('This invite works once, for one person, for 7 days. Send it privately: whoever uses it joins your team.')}</p><pre class="cx-pre" data-t></pre>`,async(f,say)=>{if(navigator.share)try{await navigator.share({text});closeSheet();return;}catch(e){if(e.name==='AbortError')return;}await navigator.clipboard.writeText(text);say(word('Copied'));},{save:navigator.share?'Send':'Copy'});el.querySelector('[data-t]').textContent=text;}
async function tmLeave(){const c=tm(),own=tmOwner();if(!confirm(own?word('Stop sharing on this phone? Your team keeps working. Team items stay on this phone as a copy. To connect again as the owner, run the setup SQL again.'):word('Leave this team? Team items stay on this phone as a copy and stop updating.')))return;
  if(!own&&!c.out)try{await tmRPC(c,'wl_leave',{});}catch(e){}
  cx().team=null;clearTimeout(tmTimer);tmBase=null;await DB.set(TMB,null);await cxSave();tmBox();drawSpace();status();toast(word('Disconnected'));}
function tmBox(){const b=$('cx-team-box');if(!b)return;const c=tm();
  if(!c){b.innerHTML=`<div class="row"><button type="button" class="btn pri" data-set>${I('plus','sm')}${word('Set up sharing')}</button><button type="button" class="btn" data-join>${I('users','sm')}${word('Join with an invite')}</button></div>`;b.querySelector('[data-set]').onclick=tmSetup;b.querySelector('[data-join]').onclick=tmJoinSheet;return;}
  const own=tmOwner();b.innerHTML=`<div class="item"><div class="h"><b>${esc(new URL(c.url).hostname)}</b></div><div class="meta">${c.last?word('Last synced')+' '+esc(cxAgo(c.last)):word('Not synced yet')}</div>${c.err?`<p class="small" style="color:var(--bad);margin:6px 0 0" role="alert">${esc(c.err)}</p>`:''}
      <div class="tm-people">${(c.people||[]).map(p=>`<div data-u="${esc(p.id)}"><span>${esc(p.name)}${p.id===c.uid?` (${word('You').toLowerCase()})`:''}<small>${p.role==='owner'?word('Owner'):word('Member')}</small></span>${own&&p.id!==c.uid?`<button type="button" class="btn sm danger" data-rm>${word('Remove')}</button>`:''}</div>`).join('')}</div></div>
    <div class="row">${own&&!c.out?`<button type="button" class="btn pri" data-inv>${I('send','sm')}${word('Invite one person')}</button>`:''}${c.out?`<button type="button" class="btn pri" data-join>${word('Join with an invite')}</button>`:`<button type="button" class="btn" data-now>${word('Sync now')}</button>`}<button type="button" class="btn danger" data-off>${own?word('Disconnect'):word('Leave team')}</button></div>`;
  const on=(s,f)=>{const x=b.querySelector(s);if(x)x.onclick=f;};on('[data-inv]',tmInvite);on('[data-join]',tmJoinSheet);on('[data-off]',tmLeave);on('[data-now]',()=>tmSync().then(()=>toast(word('Your team is in sync')),e=>toast(e.message,5000)));
  b.querySelectorAll('[data-rm]').forEach(x=>x.onclick=async()=>{const p=c.people.find(y=>y.id===x.closest('[data-u]').dataset.u);if(!p||!confirm(word('Remove from the team?')+' '+p.name+'. '+word('They stop getting updates right away, but keep what is already on their phone.')))return;try{await tmRPC(c,'wl_remove',{p_user:p.id});await tmSync();}catch(e){alert(e.message);}});}

/* ---------- the database: run once in the SQL Editor (safe to run again; it never deletes your team's items) ---------- */
const tmSQL=hash=>`-- Wadner Labs team sharing. Run this in your own Supabase project's SQL Editor.
create table if not exists public.wl_members (user_id uuid primary key, name text not null, role text not null default 'member' check (role in ('owner','member')), joined_at timestamptz not null default now());
create table if not exists public.wl_invites (code_hash text primary key, role text not null default 'member' check (role in ('owner','member')), expires_at timestamptz not null default now() + interval '7 days');
create table if not exists public.wl_items (kind text not null check (kind in ('note','rem','task')), id text not null check (length(id) <= 60), data jsonb not null default '{}', deleted boolean not null default false, rev bigint not null, by_user uuid, updated_at timestamptz not null default now(), primary key (kind, id));
create index if not exists wl_items_rev on public.wl_items (rev);
create sequence if not exists public.wl_rev;
-- nobody reads or writes the tables directly: no policies, no grants
alter table public.wl_members enable row level security;
alter table public.wl_invites enable row level security;
alter table public.wl_items enable row level security;
revoke all on public.wl_members, public.wl_invites, public.wl_items from public, anon, authenticated;
revoke all on sequence public.wl_rev from public, anon, authenticated;

create or replace function public.wl_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.wl_members where user_id = auth.uid() $$;

create or replace function public.wl_join(p_code text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if auth.uid() is null then raise exception 'WL_NOT_MEMBER'; end if;
  delete from public.wl_invites where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex') and expires_at > now() returning role into v_role;
  if v_role is null then raise exception 'WL_BAD_INVITE'; end if;
  insert into public.wl_members (user_id, name, role) values (auth.uid(), left(coalesce(nullif(trim(p_name), ''), 'Teammate'), 40), v_role)
    on conflict (user_id) do update set name = excluded.name, role = case when public.wl_members.role = 'owner' then 'owner' else excluded.role end;
  return jsonb_build_object('role', public.wl_role());
end $$;

-- sends this phone's changes and returns everything newer than p_since, in one step
create or replace function public.wl_sync(p_since bigint, p_items jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare it jsonb; cur public.wl_items; bad jsonb := '[]'; got jsonb; top bigint; n int;
begin
  if public.wl_role() is null then raise exception 'WL_NOT_MEMBER'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 then raise exception 'Too many items at once.'; end if;
  perform pg_advisory_xact_lock(20261222); -- one at a time, so nobody skips a change
  for it in select value from jsonb_array_elements(p_items) loop
    if length(it::text) > 600000 then raise exception 'An item is too big to share.'; end if;
    select * into cur from public.wl_items where kind = it->>'kind' and id = it->>'id';
    if found and cur.rev <> coalesce((it->>'base')::bigint, 0) then bad := bad || to_jsonb((it->>'kind') || ':' || (it->>'id')); continue; end if;
    insert into public.wl_items (kind, id, data, deleted, rev, by_user) values (it->>'kind', it->>'id',
      case when coalesce((it->>'deleted')::boolean, false) then '{}'::jsonb else coalesce(it->'data', '{}'::jsonb) end, coalesce((it->>'deleted')::boolean, false), nextval('public.wl_rev'), auth.uid())
      on conflict (kind, id) do update set data = excluded.data, deleted = excluded.deleted, rev = excluded.rev, by_user = excluded.by_user, updated_at = now();
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('kind', x.kind, 'id', x.id, 'data', x.data, 'deleted', x.deleted, 'rev', x.rev) order by x.rev), '[]'), coalesce(max(x.rev), p_since), count(*)
    into got, top, n from (select * from public.wl_items where rev > p_since order by rev limit 300) x;
  return jsonb_build_object('items', got, 'since', top, 'more', n = 300, 'conflicts', bad, 'role', public.wl_role(),
    'name', (select name from public.wl_members where user_id = auth.uid()),
    'people', (select jsonb_agg(jsonb_build_object('id', user_id, 'name', name, 'role', role) order by joined_at) from public.wl_members));
end $$;

create or replace function public.wl_invite(p_hash text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.wl_role() is distinct from 'owner' then raise exception 'Only the owner can invite people.'; end if;
  if p_hash !~ '^[0-9a-f]{64}$' then raise exception 'Bad invite.'; end if;
  delete from public.wl_invites where expires_at < now();
  insert into public.wl_invites (code_hash) values (p_hash);
end $$;

create or replace function public.wl_remove(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.wl_role() is distinct from 'owner' or p_user = auth.uid() then raise exception 'Only the owner can remove people.'; end if;
  delete from public.wl_members where user_id = p_user;
end $$;

create or replace function public.wl_leave() returns void language sql security definer set search_path = '' as $$
  delete from public.wl_members where user_id = auth.uid() and role <> 'owner' $$;

revoke all on function public.wl_role(), public.wl_join(text, text), public.wl_sync(bigint, jsonb), public.wl_invite(text), public.wl_remove(uuid), public.wl_leave() from public, anon;
grant execute on function public.wl_join(text, text), public.wl_sync(bigint, jsonb), public.wl_invite(text), public.wl_remove(uuid), public.wl_leave() to authenticated;
revoke all on function public.wl_role() from authenticated;

-- your own one-time code as the owner; the app already has it
insert into public.wl_invites (code_hash, role) values ('${hash}', 'owner') on conflict (code_hash) do update set role = 'owner', expires_at = now() + interval '7 days';
notify pgrst, 'reload schema';
`;
