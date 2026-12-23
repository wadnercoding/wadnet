/* Wadner Labs: the center button in the bottom bar. It opens the AI chat, shows what the AI is doing from any page, and starts
   voice typing when you are already in the chat.
   States: idle, running, listening, completed, feedback (waiting for your OK), error, syncing, offline. */
'use strict';
const CB={listening:false,ask:0,unread:'',chat:null},CB_L={idle:'Wadner',running:'Running',listening:'Listening',completed:'Done',feedback:'Feedback',error:'Error',syncing:'Syncing',offline:'Paused'};
const cbtn=$('wadnerCenterBtn'),onChat=()=>!$('v-chat').hidden;
const cbState=()=>offline()?'offline':CB.listening?'listening':CB.ask?'feedback':asking?'running':CB.unread||(memBusy?'syncing':'idle');
function cbDraw(){const s=cbState();if(cbtn.dataset.state!==s)cbtn.dataset.state=s;const l=$('wadnerFooterLabel'),t=word(CB_L[s]);if(l.textContent!==t)l.textContent=t;
  cbtn.setAttribute('aria-label',word('Chat')+(s==='idle'?'':': '+(s==='offline'?word('Offline'):t)));
  if($('vstop').hidden===CB.listening){$('vstop').hidden=!CB.listening;sync();}}
/* an answer or error that arrives while you are on another page (or another chat) waits here until you open it */
function cbDone(turn,chat){if(turn&&(!onChat()||chat&&chat!==S.cur)){CB.unread=turn.err?'error':'completed';CB.chat=chat||S.cur;}cbDraw();}
function cbSeen(){CB.unread='';CB.chat=null;}
function cbView(){if(onChat()&&CB.unread&&(!CB.chat||CB.chat===S.cur))cbSeen();if(!onChat())voiceStop();cbDraw();}
cbtn.onclick=()=>{cbtn.classList.remove('is-tapped');void cbtn.offsetWidth;cbtn.classList.add('is-tapped');
  if(CB.unread&&CB.chat&&CB.chat!==S.cur&&S.chats.some(c=>c.id===CB.chat)){openChat(CB.chat);cbSeen();cbDraw();return;}
  if(!onChat()){go('chat');return;}
  if(offline())return;CB.listening?voiceStop():voiceStart();};

/* ---------- voice typing: the phone's own speech recognition fills the message box; you still tap send ---------- */
let voiceR=null;
const VLANG={en:navigator.language&&/^en/.test(navigator.language)?navigator.language:'en-US',es:navigator.language&&/^es/.test(navigator.language)?navigator.language:'es-US',ht:'ht-HT'};
function voiceNo(m){toast(word(m||'Voice typing isn\'t available here. Use the microphone key on your keyboard.'),4500);q.focus();}
/* It turns itself off after a pause, so the microphone is never left on by accident. */
const VOICE={pause:4000,wait:9000,max:120000};let voiceT=0,voiceM=0;
function voiceStart(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){voiceNo();return;}
  const r=voiceR=new R(),had=q.value.trim(),rest=ms=>{clearTimeout(voiceT);voiceT=setTimeout(()=>{if(voiceR===r)voiceStop();},ms);};
  r.lang=VLANG[lang()]||'en-US';r.interimResults=true;r.continuous=true;
  r.onresult=e=>{if(voiceR!==r)return;rest(VOICE.pause);q.value=((had?had+' ':'')+[...e.results].map(x=>x[0].transcript.trim()).join(' ')).trim();grow();};
  r.onerror=e=>{if(voiceR!==r)return;voiceStop();if(e.error!=='no-speech'&&e.error!=='aborted')voiceNo(e.error==='not-allowed'?'Allow the microphone for Wadner Labs to use voice typing, or use the microphone key on your keyboard.':'');};
  r.onend=()=>{if(voiceR===r)voiceStop(true);};
  try{r.start();CB.listening=true;rest(VOICE.wait);clearTimeout(voiceM);voiceM=setTimeout(()=>{if(voiceR===r)voiceStop();},VOICE.max);}catch(e){voiceR=null;voiceNo();}cbDraw();}
/* Let go of the microphone for good. iPhones can keep listening after stop(), and even after they say it ended. Asking to start
   again and stopping at once is what clears it, so there we do that twice, and shut anything that still manages to start. */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
function voiceStop(over){const r=voiceR;voiceR=null;clearTimeout(voiceT);clearTimeout(voiceM);CB.listening=false;
  if(r&&(over!==true||IOS)){r.onresult=r.onerror=r.onend=null;const run=(...fs)=>{for(const f of fs)try{r[f]();}catch(e){}},shut=()=>run('stop','abort');r.onstart=shut;
    if(IOS){run('start');shut();setTimeout(()=>{if(!voiceR){run('start');shut();}},300);}else shut();setTimeout(shut,1200);}
  cbDraw();}
$('vstop').onclick=()=>voiceStop();addEventListener('pagehide',()=>voiceStop());
addEventListener('online',cbDraw);addEventListener('offline',()=>{voiceStop();cbDraw();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')voiceStop();});
cbDraw();
