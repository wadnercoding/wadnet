/* App lock and encryption.
   With the lock on, everything the app stores (profile, data file copy, notes, reminders, chats, AI keys) is encrypted on the phone
   with a random 256-bit data key (AES-GCM). That key is stored only wrapped (encrypted) twice:
   - by a key made from your passcode (PBKDF2-SHA-256, 310,000 rounds, random salt);
   - optionally by a key from Face ID or Touch ID: the phone's passkey gives a secret (WebAuthn PRF) only after it checks your face or finger.
   The passcode itself is never stored, and the app never sees your face or fingerprint: the phone checks them.
   Nothing here is ever sent anywhere. Loaded after i18n.js (word) and before app.js, which waits for lkReady before reading its data. */
const LK_KEY='wadnet.lock',LK_FAIL='wadnet.lockfail',LK_ITER=310000;
const lkB64=buf=>{const u=buf instanceof Uint8Array?buf:new Uint8Array(buf);let s='';
  for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);};
const lkUnb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const lkRand=n=>crypto.getRandomValues(new Uint8Array(n));
const lkEnc=new TextEncoder(),lkDec=new TextDecoder();

/* values as JSON, keeping files (Blobs) and binary data */
async function lkPack(v){
  if(v instanceof Blob)return {__b:lkB64(await v.arrayBuffer()),t:v.type};
  if(v instanceof ArrayBuffer)return {__ab:lkB64(v)};
  if(ArrayBuffer.isView(v))return {__u8:lkB64(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))};
  if(Array.isArray(v)){const a=[];for(const x of v)a.push(await lkPack(x));return a;}
  if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))o[k]=await lkPack(v[k]);return o;}
  return v;}
function lkUnpack(v){
  if(Array.isArray(v))return v.map(lkUnpack);
  if(v&&typeof v==='object'){if('__b' in v)return new Blob([lkUnb64(v.__b)],{type:v.t||''});if('__ab' in v)return lkUnb64(v.__ab).buffer;
    if('__u8' in v)return lkUnb64(v.__u8);const o={};for(const k of Object.keys(v))o[k]=lkUnpack(v[k]);return o;}
  return v;}
const lkIsSealed=v=>!!(v&&typeof v==='object'&&v.__lk===2);
/* encrypt a value with the data key. text:true gives strings only (for localStorage) */
async function lkSeal(v,text){const iv=lkRand(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},LK.key,lkEnc.encode(JSON.stringify(await lkPack(v))));
  return {__lk:2,iv:lkB64(iv),ct:text?lkB64(ct):ct};}
async function lkOpen(s){if(!LK.key)throw new Error('locked');
  const ct=typeof s.ct==='string'?lkUnb64(s.ct):s.ct;
  return lkUnpack(JSON.parse(lkDec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:lkUnb64(s.iv)},LK.key,ct))));}

const LK={quiet:false,key:null,
  conf(){try{const c=JSON.parse(localStorage.getItem(LK_KEY)||'null');return c&&(c.wk||c.hash)?c:null;}catch(e){return null;}},
  on(){return !!this.conf();},
  save(c){localStorage.setItem(LK_KEY,JSON.stringify(c));},
  async passKek(code,salt){const k=await crypto.subtle.importKey('raw',lkEnc.encode(code),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:lkUnb64(salt),iterations:LK_ITER},k,{name:'AES-GCM',length:256},false,['wrapKey','unwrapKey']);},
  async bioKek(secret){const k=await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:lkEnc.encode('Wadner Labs lock')},k,{name:'AES-GCM',length:256},false,['wrapKey','unwrapKey']);},
  async wrap(kek){const iv=lkRand(12);return {iv:lkB64(iv),ct:lkB64(await crypto.subtle.wrapKey('raw',this.key,kek,{name:'AES-GCM',iv}))};},
  async unwrap(kek,w){return crypto.subtle.unwrapKey('raw',lkUnb64(w.ct),kek,{name:'AES-GCM',iv:lkUnb64(w.iv)},{name:'AES-GCM',length:256},true,['encrypt','decrypt']);},
  /* first passcode: a new data key. Later: the same data key, wrapped with the new passcode */
  async set(code){const old=this.conf()||{};if(!this.key)this.key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
    const salt=lkB64(lkRand(16));const wk={pass:await this.wrap(await this.passKek(code,salt))};
    if(old.wk&&old.wk.bio&&old.cred){wk.bio=old.wk.bio;}
    this.save({v:2,salt,len:code.length,delay:old.delay||0,cred:wk.bio?old.cred:null,bioSalt:wk.bio?old.bioSalt:null,wk});},
  /* checks the passcode by unwrapping the data key with it; an old (unencrypted) lock is checked by its hash */
  async check(code){const c=this.conf();if(!c)return true;
    if(c.wk){try{const k=await this.unwrap(await this.passKek(code,c.salt),c.wk.pass);if(!this.key)this.key=k;return true;}catch(e){return false;}}
    const h=lkB64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:lkUnb64(c.salt),iterations:c.iter},
      await crypto.subtle.importKey('raw',lkEnc.encode(code),'PBKDF2',false,['deriveBits']),256));
    if(h!==c.hash)return false;LK.upgradeWith=code;return true;},
  off(){localStorage.removeItem(LK_KEY);localStorage.removeItem(LK_FAIL);this.key=null;},
  setDelay(m){const c=this.conf();if(c){c.delay=m;this.save(c);}},
  async bioAvailable(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());}
    catch(e){return false;}},
  /* the secret Face ID or Touch ID gives for this app (WebAuthn PRF) */
  async bioSecret(credId,salt){const a=await navigator.credentials.get({publicKey:{challenge:lkRand(32),
      allowCredentials:[{type:'public-key',id:credId}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
    const r=(a.getClientExtensionResults().prf||{}).results;if(!r||!r.first)throw Object.assign(new Error('noprf'),{name:'NoPRF'});return r.first;},
  async bioAdd(){if(!this.key)throw new Error('locked');this.quiet=true;try{
    const salt=lkRand(32);
    const cred=await navigator.credentials.create({publicKey:{challenge:lkRand(32),rp:{name:'Wadner Labs'},
      user:{id:lkRand(16),name:'Wadner Labs lock',displayName:'Wadner Labs lock'},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,attestation:'none',
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
      extensions:{prf:{eval:{first:salt}}}}});
    let secret=((cred.getClientExtensionResults().prf||{}).results||{}).first;
    if(!secret)secret=await this.bioSecret(cred.rawId,salt);
    const c=this.conf();c.wk.bio=await this.wrap(await this.bioKek(secret));c.cred=lkB64(cred.rawId);c.bioSalt=lkB64(salt);this.save(c);}
    finally{setTimeout(()=>this.quiet=false,800);}},
  bioOff(){const c=this.conf();if(c){c.cred=null;c.bioSalt=null;if(c.wk)delete c.wk.bio;this.save(c);}},
  async bio(){const c=this.conf();if(!c||!c.cred||!c.wk||!c.wk.bio)return false;this.quiet=true;try{
    const k=await this.unwrap(await this.bioKek(await this.bioSecret(lkUnb64(c.cred),lkUnb64(c.bioSalt))),c.wk.bio);
    if(!this.key)this.key=k;return true;}finally{setTimeout(()=>this.quiet=false,800);}}};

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
  if(o.text){inp.removeAttribute('inputmode');inp.removeAttribute('pattern');inp.maxLength=128;inp.classList.add('lock-text');}
  inp.setAttribute('aria-label',o.text?word('Password'):word('Passcode'));btn.textContent=o.button||word('Unlock');
  bioB.textContent=word('Use Face ID or Touch ID');fg.textContent=word('Forgot passcode?');cn.textContent=word('Cancel');
  document.body.appendChild(el);lkHideRest(true);
  let working=false,timer=0;
  const finish=v=>{clearTimeout(timer);el.remove();if(!document.querySelector('.lock'))lkHideRest(false);done(v);};
  const wait=()=>{clearTimeout(timer);if(!o.counts)return false;const left=Math.ceil((lkFails.get().until-Date.now())/1000);
    inp.disabled=btn.disabled=left>0;if(left>0){msg.textContent=word('Too many tries. Try again in')+' '+left+' s.';timer=setTimeout(wait,1000);return true;}
    if(msg.dataset.w){msg.textContent='';delete msg.dataset.w;}return false;};
  const shake=()=>{const b=el.querySelector('.lock-in');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');};
  const submit=async()=>{const v=inp.value;if(working||!v||wait())return;working=true;btn.disabled=true;let r;
    try{r=await o.check(v);}catch(e){r=word('Something went wrong. Try again.');}working=false;btn.disabled=false;
    if(r===true){if(o.counts)lkFails.ok();finish(v);return;}
    inp.value='';if(o.counts)lkFails.bad();if(wait())msg.dataset.w='1';else msg.textContent=r;shake();inp.focus();};
  el.querySelector('form').onsubmit=e=>{e.preventDefault();submit();};
  inp.oninput=()=>{if(o.text){msg.textContent='';return;}const c=inp.value.replace(/\D/g,'').slice(0,12);if(c!==inp.value)inp.value=c;if(!wait())msg.textContent='';
    if(o.len&&c.length===o.len)submit();};
  const tryBio=async auto=>{try{if(await LK.bio()){lkFails.ok();finish(true);}}
    catch(e){if(!auto)msg.textContent=word('Face ID or Touch ID didn\u2019t work. Use your passcode.');}};
  if(o.bio){bioB.hidden=false;bioB.onclick=()=>tryBio(false);}
  if(o.forgot){fg.hidden=false;fg.onclick=o.forgot;}
  if(o.cancel){cn.hidden=false;cn.onclick=()=>finish(null);}
  el.addEventListener('keydown',e=>{if(e.key==='Escape'&&o.cancel)finish(null);});
  wait();setTimeout(()=>{if(!inp.disabled)inp.focus();},60);
  if(o.bio&&o.autoBio)setTimeout(()=>tryBio(true),250);});}

/* forgot the passcode: Face ID or Touch ID still works; otherwise the data can't be decrypted, so the only way in is to erase it */
async function lkForgot(){
  if(!confirm(word('Without your passcode, the only way back in is to erase everything Wadner Labs keeps on this phone: profile, data file copy, notes, reminders, chats and AI keys. You can then restore a backup. Erase now?')))return;
  if(!confirm(word('Erase everything? This can\u2019t be undone.')))return;
  try{if(typeof DB!=='undefined')await DB.clear();}catch(e){}
  Object.keys(localStorage).filter(k=>k.startsWith('wadnet.')&&k!=='wadnet.lang').forEach(k=>localStorage.removeItem(k));
  LK.key=null;location.reload();}

let lkLocked=false,lkOpenNow=null;
/* resolves once the app may read its data: right away with no lock, after the first unlock with one */
const lkReady=new Promise(r=>lkOpenNow=r);
async function lkScreen(){if(lkLocked||!LK.on())return;lkLocked=true;const c=LK.conf();const bio=!!(c.cred&&c.wk&&c.wk.bio);
  await lkAsk({title:word('Wadner Labs is locked'),sub:word(bio?'Use Face ID or Touch ID, or enter your passcode':'Enter your passcode'),
    len:c.len,counts:true,bio,autoBio:true,forgot:lkForgot,check:async v=>await LK.check(v)||word('Wrong passcode')});
  lkLocked=false;lkOpenNow();}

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
  return !!(await lkAsk({title,sub:word('Enter your passcode'),len:c.len,counts:true,cancel:true,bio:!!(c.cred&&c.wk&&c.wk.bio),
    check:async v=>await LK.check(v)||word('Wrong passcode')}));}

/* backups: always encrypted with a password chosen when saving (PBKDF2-SHA-256, 600,000 rounds, then AES-GCM 256).
   A backup file can sit in iCloud Drive or anywhere else, so it needs a password longer than a passcode. */
async function lkBackupKey(pass,salt,iter){
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},
    await crypto.subtle.importKey('raw',lkEnc.encode(pass),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function lkSealBackup(obj,pass){const salt=lkRand(16),iv=lkRand(12),iter=600000;
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await lkBackupKey(pass,salt,iter),lkEnc.encode(JSON.stringify(obj)));
  return {app:'wadnet',encrypted:{v:1,cipher:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iter,salt:lkB64(salt),iv:lkB64(iv)},data:lkB64(ct)};}
async function lkOpenBackup(j,pass){const e=j.encrypted;
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:lkUnb64(e.iv)},await lkBackupKey(pass,lkUnb64(e.salt),Math.min(+e.iter||600000,5e6)),lkUnb64(j.data));
  return JSON.parse(lkDec.decode(pt));}
async function lkNewPass(){
  const a=await lkAsk({title:word('Backup password'),sub:word('At least 8 characters. You need it to restore this backup, and it can\u2019t be recovered.'),
    text:true,cancel:true,button:word('Next'),check:async v=>v.length>=8||word('Use at least 8 characters')});
  if(!a)return null;
  const b=await lkAsk({title:word('Enter it again'),sub:'',text:true,cancel:true,button:word('Done'),
    check:async v=>v===a||word('Those don\u2019t match. Try again.')});
  return b?a:null;}
async function lkAskBackup(j){let out=null;
  const ok=await lkAsk({title:word('Backup password'),sub:word('Enter the password you chose when you saved this backup'),text:true,cancel:true,button:word('Open'),
    check:async v=>{try{out=await lkOpenBackup(j,v);return true;}catch(e){return word('Wrong password');}}});
  return ok?out:null;}

/* lock when the app opens, and when it comes back after the chosen time away */
if(LK.on())lkScreen();else lkOpenNow();
let lkAway=0;
document.addEventListener('visibilitychange',()=>{const c=LK.conf();if(!c||LK.quiet)return;
  if(document.visibilityState==='hidden'){lkAway=Date.now();if(!(c.delay>0))lkScreen();return;}
  if(lkAway&&Date.now()-lkAway>=c.delay*60e3)lkScreen();lkAway=0;});
