/* Wadner Labs: Personal and Team spaces, the feed page and the offline bar.
   Each space has its own notes, reminders, tasks and chats (S.notes and the rest always mean the space you are in; see app.js).
   In Team, the AI never sees the personal data file, profile or personal items. Paid jobs are shared through GitHub, and Team
   items through your own Supabase project if you connect one (team.js). */
'use strict';
const SPK='wadnet.space',TNK='wadnet.teamnote';
const teamOn=()=>!!jobCf().repo||!!(tm()&&!tm().out),meOn=()=>!!S.lab||hasProf();
/* the switch in the header: each side has a light that is green when its data is connected */
function drawSpace(){const t=inTeam();document.body.classList.toggle('team',t);$('space').querySelectorAll('[data-sp]').forEach(b=>{const k=b.dataset.sp,on=(k==='team')===t,lit=k==='team'?teamOn():meOn();
    b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;b.classList.toggle('on',on);b.classList.toggle('lit',lit);
    const s=k==='team'?(lit?word('Team, connected to')+' '+[tm()&&!tm().out&&'Supabase',jobCf().repo].filter(Boolean).join(' + '):word('Team, nothing connected')):(lit?word('Personal, data loaded'):word('Personal, no data yet'));b.title=s;b.setAttribute('aria-label',s);});
  const n=$('teamnote');n.hidden=!t||localStorage.getItem(TNK)===(tm()?'2':'1')||!$('v-settings').hidden;
  n.firstElementChild.textContent=word(tm()?'Your team sees everything here except chats and attached files.':'Only paid jobs are shared with your team. Team notes, reminders, tasks and chats stay on this phone until you set up Team sharing in Settings.');}
let asking=0;
function setSpace(k){k=k==='team'?'team':'me';if(k===S.space)return true;
  if(asking){toast(word('Wait for the answer to finish, then switch.'));return false;}
  if(!$('note-page').hidden)closeNote();closeSheet();jobClosePage();helpClose();closeDrawer();swOpen=null;
  $('actbar').hidden=true;clearTimeout(undoBar.t); /* an Undo belongs to the space it happened in */
  cbSeen();S.draft={t:q.value,p:pending};S.space=k;q.value=(S.draft||{t:''}).t;pending=(S.draft||{p:[]}).p;drawPending();grow();voiceStop();localStorage.setItem(SPK,k);hookSeen=null;hookTasks();buildDocs();spaceDraw();if(S.updated)updateReady();return true;}
function spaceDraw(){badge();tkBadge();drawChip();drawNotes();drawRems();drawDue();drawTasks();drawFeed();drawDrawer();renderChat();status();tmFresh();if(!$('v-tasks').hidden)jobFresh();sync();}
$('space').querySelectorAll('[data-sp]').forEach(b=>{b.onclick=()=>setSpace(b.dataset.sp);
  b.onkeydown=e=>{if(/^Arrow/.test(e.key)){e.preventDefault();if(setSpace(inTeam()?'me':'team'))$('space').querySelector('.on').focus();}};});
$('teamnote-x').onclick=()=>{localStorage.setItem(TNK,tm()?'2':'1');drawSpace();};

/* ---------- feed: an empty page for now ---------- */
function drawFeed(){$('feed').innerHTML=`<div class="empty-chat"><div class="logo">${I('feed')}</div><b>${word(inTeam()?'Team feed':'Your feed')}</b><p class="small">${word('Nothing here yet.')}</p></div>`;}

/* ---------- offline ---------- */
const offline=()=>navigator.onLine===false;
function drawOffline(){$('offbar').hidden=!offline();}
addEventListener('online',()=>{drawOffline();if(!$('v-tasks').hidden)jobFresh();});addEventListener('offline',drawOffline);
/* the AI needs internet: search this phone instead, and keep the question in the box */
function askOffline(v){$('q').value=v;grow();if(v)showResults(v);toast(word(v?'You\'re offline, so this searched your phone. Your question is still in the box.':'You\'re offline. Your files are still attached; send them when you\'re back online.'),4500);}
