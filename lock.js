/* App lock: a passcode, and optionally Face ID or Touch ID, before the app shows anything.
   It keeps other people out of the app on this phone. It does not encrypt the data stored on the phone.
   Loaded after i18n.js (word, lang) and before app.js, so the lock covers the app before anything is drawn. */
const LK_KEY='wadnet.lock',LK_FAIL='wadnet.lockfail',LK_UNL='wadnet.unl';
const lkB64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const lkUnb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const LK={quiet:false,
  conf(){try{const c=JSON.parse(localStorage.getItem(LK_KEY)||'null');return c&&c.hash?c:null;}catch(e){return null;}},
  on(){return !!this.conf();},
  save(c){localStorage.setItem(LK_KEY,JSON.stringify(c));},
  async hash(code,salt,iter){
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
    return lkB64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:lkUnb64(salt),iterations:iter},k,256));},
  async set(code){const old=this.conf()||{},salt=lkB64(crypto.getRandomValues(new Uint8Array(16))),iter=310000;
    this.save({v:1,salt,iter,hash:await this.hash(code,salt,iter),len:code.length,cred:old.cred||null,delay:old.delay||0});},
  async check(code){const c=this.conf();if(!c)return true;const h=await this.hash(code,c.salt,c.iter);
    let d=h.length^c.hash.length;for(let i=0;i<h.length;i++)d|=h.charCodeAt(i)^(c.hash.charCodeAt(i)||0);return d===0;},
  off(){localStorage.removeItem(LK_KEY);localStorage.removeItem(LK_FAIL);},
  setDelay(m){const c=this.conf();if(c){c.delay=m;this.save(c);}},
  async bioAvailable(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());}
    catch(e){return false;}},
  async bioAdd(){this.quiet=true;try{
    const cred=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Wadner Labs'},
      user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'Wadner Labs lock',displayName:'Wadner Labs lock'},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,attestation:'none',
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'}}});
    const c=this.conf();c.cred=lkB64(cred.rawId);this.save(c);}finally{setTimeout(()=>this.quiet=false,800);}},
  bioOff(){const c=this.conf();if(c){c.cred=null;this.save(c);}},
  async bio(){const c=this.conf();if(!c||!c.cred)return false;this.quiet=true;try{
    const a=await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials:[{type:'public-key',id:lkUnb64(c.cred)}],userVerification:'required',timeout:60000}});
    return !!(new Uint8Array(a.response.authenticatorData)[32]&4);/* the "user verified" flag */}
    finally{setTimeout(()=>this.quiet=false,800);}}};

/* wrong tries: after 5, wait 30 s, then 1, 5 and 15 minutes */
const lkFails={get(){try{return JSON.parse(localStorage.getItem(LK_FAIL)||'null')||{n:0,until:0};}catch(e){return {n:0,until:0};}},
  bad(){const f=this.get();f.n++;const w=[0,0,0,0,0,30,60,300,900][Math.min(f.n,8)]*1000;f.until=w?Date.now()+w:0;
    localStorage.setItem(LK_FAIL,JSON.stringify(f));},
  ok(){localStorage.removeItem(LK_FAIL);}};

/* everything but the lock screens is hidden from taps, the keyboard and screen readers while one is open */
function lkHideRest(on){[...document.body.children].forEach(el=>{if(el.classList.contains('lock'))return;
  if(on){if(!el.hasAttribute('data-lk')){el.setAttribute('data-lk',(el.inert?'i':'')+(el.getAttribute('aria-hidden')==='true'?'h':''));
    el.inert=true;el.setAttribute('aria-hidden','true');}}
  else if(el.hasAttribute('data-lk')){const k=el.getAttribute('data-lk');el.inert=k.includes('i');
    if(k.includes('h'))el.setAttribute('aria-hidden','true');else el.removeAttribute('aria-hidden');el.removeAttribute('data-lk');}});}

/* one passcode screen. o: title, sub, len (submit when this many digits), counts (wrong tries wait), check(v) -> true or a message,
   cancel, bio, autoBio, forgot. Resolves with the passcode, true (Face ID / Touch ID) or null (cancelled). */
function lkAsk(o){return new Promise(done=>{
  const el=document.createElement('div');el.className='lock';el.setAttribute('translate','no');el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');el.setAttribute('aria-label',o.title);
  el.innerHTML=`<div class="lock-in"><div class="logo lock-logo">W</div><h2></h2><p class="lock-sub"></p>
    <form class="lock-form" novalidate><input type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="12"
      enterkeyhint="done"><p class="lock-msg" role="alert"></p><button class="btn pri" type="submit"></button></form>
    <button class="btn" type="button" data-bio hidden></button>
    <div class="lock-links"><button type="button" class="lock-link" data-forgot hidden></button>
    <button type="button" class="lock-link" data-cancel hidden></button></div></div>`;
  el.querySelector('h2').textContent=o.title;el.querySelector('.lock-sub').textContent=o.sub||'';
  const inp=el.querySelector('input'),msg=el.querySelector('.lock-msg'),btn=el.querySelector('.lock-form button'),
    bioB=el.querySelector('[data-bio]'),fg=el.querySelector('[data-forgot]'),cn=el.querySelector('[data-cancel]');
  inp.setAttribute('aria-label',word('Passcode'));btn.textContent=o.button||word('Unlock');
  bioB.textContent=word('Use Face ID or Touch ID');fg.textContent=word('Forgot passcode?');cn.textContent=word('Cancel');
  document.body.appendChild(el);lkHideRest(true);
  let working=false,timer=0;
  const finish=v=>{clearTimeout(timer);el.remove();if(!document.querySelector('.lock'))lkHideRest(false);done(v);};
  const wait=()=>{clearTimeout(timer);if(!o.counts)return false;const left=Math.ceil((lkFails.get().until-Date.now())/1000);
    inp.disabled=btn.disabled=left>0;if(left>0){msg.textContent=word('Too many tries. Try again in')+' '+left+' s.';timer=setTimeout(wait,1000);return true;}
    if(msg.dataset.w){msg.textContent='';delete msg.dataset.w;}return false;};
  const shake=()=>{const b=el.querySelector('.lock-in');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');};
  const submit=async()=>{const v=inp.value;if(working||!v||wait())return;working=true;let r;
    try{r=await o.check(v);}catch(e){r=word('Something went wrong. Try again.');}working=false;
    if(r===true){if(o.counts)lkFails.ok();finish(v);return;}
    inp.value='';if(o.counts)lkFails.bad();if(wait())msg.dataset.w='1';else msg.textContent=r;shake();inp.focus();};
  el.querySelector('form').onsubmit=e=>{e.preventDefault();submit();};
  inp.oninput=()=>{const c=inp.value.replace(/\D/g,'').slice(0,12);if(c!==inp.value)inp.value=c;if(!wait())msg.textContent='';
    if(o.len&&c.length===o.len)submit();};
  const tryBio=async auto=>{try{if(await LK.bio()){lkFails.ok();finish(true);}}
    catch(e){if(!auto)msg.textContent=word('Face ID or Touch ID didn\u2019t work. Use your passcode.');}};
  if(o.bio){bioB.hidden=false;bioB.onclick=()=>tryBio(false);}
  if(o.forgot){fg.hidden=false;fg.onclick=o.forgot;}
  if(o.cancel){cn.hidden=false;cn.onclick=()=>finish(null);}
  el.addEventListener('keydown',e=>{if(e.key==='Escape'&&o.cancel)finish(null);});
  wait();setTimeout(()=>{if(!inp.disabled)inp.focus();},60);
  if(o.bio&&o.autoBio)setTimeout(()=>tryBio(true),250);});}

/* forgot the passcode: Face ID or Touch ID still works; otherwise the only way in is to erase this app's data */
async function lkForgot(){
  if(!confirm(word('Without your passcode, the only way back in is to erase everything Wadner Labs keeps on this phone: profile, data file copy, notes, reminders, chats and AI keys. You can then restore a backup. Erase now?')))return;
  if(!confirm(word('Erase everything? This can\u2019t be undone.')))return;
  try{if(typeof DB!=='undefined')await DB.clear();}catch(e){}
  Object.keys(localStorage).filter(k=>k.startsWith('wadnet.')&&k!=='wadnet.lang').forEach(k=>localStorage.removeItem(k));
  try{sessionStorage.removeItem(LK_UNL);}catch(e){}
  location.reload();}

let lkLocked=false;
async function lkScreen(){if(lkLocked||!LK.on())return;lkLocked=true;const c=LK.conf();
  await lkAsk({title:word('Wadner Labs is locked'),sub:word(c.cred?'Use Face ID or Touch ID, or enter your passcode':'Enter your passcode'),
    len:c.len,counts:true,bio:!!c.cred,autoBio:true,forgot:lkForgot,check:async v=>await LK.check(v)||word('Wrong passcode')});
  lkLocked=false;try{sessionStorage.setItem(LK_UNL,String(Date.now()));}catch(e){}}

/* new passcode, typed twice */
async function lkNewCode(title){
  const a=await lkAsk({title:title||word('Choose a passcode'),sub:word('4 to 12 digits'),cancel:true,button:word('Next'),
    check:async v=>/^\d{4,12}$/.test(v)||word('Use 4 to 12 digits')});
  if(!a)return null;
  const b=await lkAsk({title:word('Enter it again'),sub:'',cancel:true,len:a.length,button:word('Done'),
    check:async v=>v===a||word('Those don\u2019t match. Try again.')});
  return b?a:null;}

/* ask for the current passcode (or Face ID / Touch ID) before changing the lock */
async function lkVerify(title){const c=LK.conf();if(!c)return true;
  return !!(await lkAsk({title,sub:word('Enter your passcode'),len:c.len,counts:true,cancel:true,bio:!!c.cred,
    check:async v=>await LK.check(v)||word('Wrong passcode')}));}

/* lock when the app opens, and when it comes back after the chosen time away (a reload just after unlocking doesn't ask again) */
(()=>{if(!LK.on())return;
  let recent=0;try{recent=+(sessionStorage.getItem(LK_UNL)||0);}catch(e){}
  const nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
  if(!(nav.type==='reload'&&Date.now()-recent<60e3))lkScreen();})();
let lkAway=0;
document.addEventListener('visibilitychange',()=>{const c=LK.conf();if(!c||LK.quiet)return;
  if(document.visibilityState==='hidden'){lkAway=Date.now();if(!(c.delay>0))lkScreen();return;}
  if(lkAway&&Date.now()-lkAway>=c.delay*60e3)lkScreen();lkAway=0;});
