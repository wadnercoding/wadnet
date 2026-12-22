/* Wadner Labs help: Settings → Help. Each text is [English, Haitian Creole, Spanish]. Text can use **bold**, "- " and "1. " lists.
   To add a topic, add one entry to HELP: id, icon, title, text lines, and an optional button that opens the right place. */
'use strict';
const HELP=[
 {g:['Get started','Kòmanse','Empezar'],t:[
  {id:'start',ic:'spark',h:['Set up Wadner Labs','Konfigire Wadner Labs','Configurar Wadner Labs'],b:[
   ['Wadner Labs answers from what it knows about you. Give it that in one of two ways, or both:','Wadner Labs reponn ak sa li konnen sou ou. Ba li enfòmasyon sa yo nan youn nan de fason, oswa toude:','Wadner Labs responde con lo que sabe de ti. Dale esa información de una de dos maneras, o ambas:'],
   ['- **Answer a few questions** about your goals, projects and how it should push back.','- **Reponn kèk kesyon** sou objektif ou, pwojè ou ak kijan pou li pouse ou.','- **Responde unas preguntas** sobre tus metas, tus proyectos y cómo debe insistirte.'],
   ['- **Load a data file** (.json) with your own information. You can download a template first.','- **Chaje yon fichye done** (.json) ak pwòp enfòmasyon ou. Ou ka telechaje yon modèl anvan.','- **Carga un archivo de datos** (.json) con tu información. Primero puedes descargar una plantilla.'],
   ['You can change or remove either one later.','Ou ka chanje oswa retire nenpòt nan yo pita.','Puedes cambiar o quitar cualquiera más tarde.']],
   go:[['Your profile and data file','Pwofil ou ak fichye done','Tu perfil y archivo de datos'],()=>openSet('datacard')]},
  {id:'install',ic:'phone',h:['Install and update the app','Enstale ak mete aplikasyon an ajou','Instalar y actualizar la app'],b:[
   ['1. Open the app\'s address in **Safari**.','1. Louvri adrès aplikasyon an nan **Safari**.','1. Abre la dirección de la app en **Safari**.'],
   ['2. Tap **Share → Add to Home Screen**.','2. Peze **Pataje → Ajoute sou Ekran Dakèy**.','2. Toca **Compartir → Agregar a inicio**.'],
   ['3. Open it from its own icon from then on.','3. Apre sa, louvri li ak pwòp ikòn li.','3. Desde entonces, ábrela con su propio icono.'],
   ['Updates arrive by themselves. If something looks old, close the app fully and open it again. Don\'t delete the app to update it: that can erase your data.','Mizajou yo vini poukont yo. Si yon bagay sanble vye, fèmen aplikasyon an nèt epi relouvri li. Pa efase aplikasyon an pou mete l ajou: sa ka efase done ou.','Las actualizaciones llegan solas. Si algo se ve viejo, cierra la app por completo y ábrela otra vez. No borres la app para actualizarla: eso puede borrar tus datos.']],
   go:[['Check for updates','Verifye mizajou','Buscar actualizaciones'],()=>openSet('about')]}]},
 {g:['Everyday use','Chak jou','Uso diario'],t:[
  {id:'chat',ic:'chat',h:['Chat and search','Chat ak rechèch','Chat y búsqueda'],b:[
   ['- **AI switch on:** your question goes to the AI model you picked, with the matching parts of your data.','- **AI limen:** kesyon ou ale jwenn modèl AI ou chwazi a, ak pati nan done ou ki koresponn.','- **IA encendida:** tu pregunta va al modelo de IA que elegiste, con las partes de tus datos que correspondan.'],
   ['- **AI switch off:** the same box searches your data, notes, tasks and reminders. No key or internet needed.','- **AI etenn:** menm bwat la chèche nan done, nòt, travay ak rapèl ou. Li pa bezwen kle ni entènèt.','- **IA apagada:** la misma caja busca en tus datos, notas, tareas y recordatorios. Sin clave ni internet.'],
   ['- **+** adds photos, videos or files.','- **+** ajoute foto, videyo oswa fichye.','- **+** agrega fotos, videos o archivos.'],
   ['- Under an answer, tap **Note, Reminder or Task** to save it. Select part of it to save only that part.','- Anba yon repons, peze **Nòt, Rapèl oswa Travay** pou sove li. Chwazi yon pati pou sove sèlman pati sa a.','- Bajo una respuesta, toca **Nota, Recordatorio o Tarea** para guardarla. Selecciona una parte para guardar solo esa.'],
   ['The app opens on a new chat each time. Earlier chats are in the menu at the top left.','Aplikasyon an louvri sou yon nouvo chat chak fwa. Ansyen chat yo nan meni anwo agoch la.','La app abre con un chat nuevo cada vez. Los anteriores están en el menú de arriba a la izquierda.']],
   go:[['Open chat','Louvri chat la','Abrir el chat'],()=>go('chat')]},
  {id:'ai',ic:'spark',h:['Add an AI service and pick a model','Ajoute yon sèvis IA epi chwazi yon modèl','Agregar un servicio de IA y elegir modelo'],b:[
   ['1. Get an API key from Claude, ChatGPT, Gemini, DeepSeek or another service. The service bills you for use.','1. Pran yon kle API nan Claude, ChatGPT, Gemini, DeepSeek oswa yon lòt sèvis. Se sèvis la ki fè ou peye.','1. Consigue una clave API de Claude, ChatGPT, Gemini, DeepSeek u otro servicio. El servicio te cobra el uso.'],
   ['2. In Settings → AI services, tap Add, paste the key and tap **Load models**.','2. Nan Paramèt → Sèvis IA, peze Ajoute, kole kle a epi peze **Chaje modèl**.','2. En Ajustes → Servicios de IA, toca Agregar, pega la clave y toca **Cargar modelos**.'],
   ['3. In a chat, tap the model name above the message box to switch.','3. Nan yon chat, peze non modèl la anwo bwat mesaj la pou chanje.','3. En un chat, toca el nombre del modelo sobre la caja de mensaje para cambiarlo.'],
   ['Your key stays on this phone and goes only to that service.','Kle ou rete sou telefòn sa a epi li ale sèlman nan sèvis sa a.','Tu clave se queda en este teléfono y solo va a ese servicio.']],
   go:[['AI services','Sèvis IA','Servicios de IA'],()=>openSet('aicard')]},
  {id:'tasks',ic:'tasks',h:['Tasks','Travay','Tareas'],b:[
   ['- Tap **+** to add a task, with sub-tasks, a project and a due date if you want them.','- Peze **+** pou ajoute yon travay, ak sou-travay, yon pwojè ak yon dat si ou vle.','- Toca **+** para agregar una tarea, con subtareas, proyecto y fecha si quieres.'],
   ['- **Ask** on a task opens a chat that already knows it.','- **Mande** sou yon travay louvri yon chat ki deja konnen li.','- **Preguntar** en una tarea abre un chat que ya la conoce.'],
   ['- Ask the AI for a plan and add its tasks with one tap.','- Mande AI a yon plan epi ajoute travay li yo ak yon sèl peze.','- Pide un plan a la IA y agrega sus tareas con un toque.'],
   ['- **Template, Import and Export** move tasks in and out as a file.','- **Modèl, Enpòte ak Ekspòte** fè travay yo antre ak soti kòm yon fichye.','- **Plantilla, Importar y Exportar** mueven tareas en un archivo.']],
   go:[['Open Tasks','Louvri Travay','Abrir Tareas'],()=>{jobView='mine';go('tasks');}]},
  {id:'notes',ic:'note',h:['Notes','Nòt','Notas'],b:[
   ['- Tap a note to open it. The back arrow saves it.','- Peze yon nòt pou louvri li. Flèch retounen an sove li.','- Toca una nota para abrirla. La flecha de volver la guarda.'],
   ['- Swipe right to pin it, or left to delete it.','- Glise adwat pou epengle li, oswa agoch pou efase li.','- Desliza a la derecha para fijarla o a la izquierda para borrarla.'],
   ['- In chat, start a message with **note:** to save it straight to Notes.','- Nan chat la, kòmanse yon mesaj ak **note:** pou sove li dirèkteman nan Nòt.','- En el chat, empieza un mensaje con **note:** para guardarlo directo en Notas.']],
   go:[['Open Notes','Louvri Nòt','Abrir Notas'],()=>go('notes')]},
  {id:'rem',ic:'bell',h:['Reminders and alerts','Rapèl ak alèt','Recordatorios y alertas'],b:[
   ['Reminders show as a calendar or a list, with a priority and a colored flag if you want them.','Rapèl yo parèt kòm kalandriye oswa lis, ak yon priyorite ak yon drapo koulè si ou vle.','Los recordatorios se ven como calendario o lista, con prioridad y bandera de color si quieres.'],
   ['**The app can\'t ring your phone by itself.** Add the reminder to Calendar when you save it, and your iPhone alerts you.','**Aplikasyon an pa ka fè telefòn ou sonnen poukont li.** Ajoute rapèl la nan Kalandriye lè w ap sove li, epi iPhone ou ap avèti ou.','**La app no puede hacer sonar el teléfono por sí sola.** Agrega el recordatorio al Calendario al guardarlo y tu iPhone te avisará.']],
   go:[['Open Reminders','Louvri Rapèl','Abrir Recordatorios'],()=>go('rem')]}]},
 {g:['Paid jobs for your team','Travay peye pou ekip ou','Trabajos pagados para tu equipo'],t:[
  {id:'jobs',ic:'tasks',h:['What\'s best for paid jobs','Sa ki pi bon pou travay peye','Lo mejor para trabajos pagados'],b:[
   ['Use **GitHub as the job board** and the app as the window into it, under Tasks → **Team jobs**:','Itilize **GitHub kòm tablo travay la** epi aplikasyon an kòm fenèt pou wè li, nan Travay → **Travay ekip**:','Usa **GitHub como tablero de trabajos** y la app como la ventana para verlo, en Tareas → **Trabajos del equipo**:'],
   ['1. You post a job with a fee, or turn one of your tasks into a job.','1. Ou afiche yon travay ak yon pri, oswa ou fè youn nan travay ou yo tounen yon travay peye.','1. Publicas un trabajo con su pago, o conviertes una de tus tareas en trabajo.'],
   ['2. A teammate taps **Claim**, and you tap **Give to** them.','2. Yon moun nan ekip la peze **Pran li**, epi ou peze **Bay** li.','2. Alguien del equipo toca **Tomar** y tú tocas **Dar a** esa persona.'],
   ['3. They hand in a pull request link.','3. Li remèt yon lyen pull request.','3. Entrega el enlace de un pull request.'],
   ['4. You pay them outside the app, then tap **Record payment**. The app never sends money, but it totals payments and exports them for your records.','4. Ou peye li andeyò aplikasyon an, epi peze **Anrejistre peman**. Aplikasyon an pa janm voye lajan, men li fè total peman yo epi ekspòte yo pou dosye ou.','4. Le pagas fuera de la app y tocas **Registrar pago**. La app nunca envía dinero, pero suma los pagos y los exporta para tus registros.']],
   go:[['Open Team jobs','Louvri Travay ekip','Abrir Trabajos del equipo'],()=>{jobView='jobs';go('tasks');}]},
  {id:'invite',ic:'link',h:['Invite people to your jobs','Envite moun nan travay ou yo','Invitar gente a tus trabajos'],b:[
   ['Use **Copy team link** in Settings → Team jobs and send it to them. The link holds the repo name only.','Itilize **Kopye lyen ekip la** nan Paramèt → Travay ekip epi voye li ba yo. Lyen an gen non depo a sèlman.','Usa **Copiar enlace del equipo** en Ajustes → Trabajos del equipo y envíaselo. El enlace solo lleva el nombre del repositorio.'],
   ['They need a free GitHub account but no token. For them, Claim copies a short comment and opens GitHub to paste it.','Yo bezwen yon kont GitHub gratis, men pa yon token. Pou yo, Pran li kopye yon ti kòmantè epi louvri GitHub pou yo kole li.','Necesitan una cuenta gratuita de GitHub, pero no un token. Para ellos, Tomar copia un comentario corto y abre GitHub para pegarlo.']],
   go:[['Team jobs settings','Paramèt Travay ekip','Ajustes de Trabajos del equipo'],()=>openSet('cx-jobs')]},
  {id:'before',ic:'flag',h:['Before you invite anyone','Anvan ou envite nenpòt moun','Antes de invitar a alguien'],b:[
   ['- **Use a separate public repo for jobs.** Only you can set fees there. In a private repo, anyone you add can edit them.','- **Itilize yon depo piblik apa pou travay yo.** Se ou sèl ki ka mete pri la. Nan yon depo prive, nenpòt moun ou ajoute ka chanje yo.','- **Usa un repositorio público aparte para los trabajos.** Solo tú puedes poner los pagos allí. En uno privado, cualquiera que agregues puede cambiarlos.'],
   ['- **If your code is private,** whoever gets a job still needs access to that repo, and on a personal account GitHub gives them write access.','- **Si kòd ou prive,** moun ki jwenn yon travay la toujou bezwen aksè nan depo sa a, epi sou yon kont pèsonèl GitHub ba li dwa pou l ekri.','- **Si tu código es privado,** quien reciba un trabajo necesita acceso a ese repositorio, y en una cuenta personal GitHub le da permiso de escritura.'],
   ['- **Use one board.** If a website also lists the jobs and keeps its own claims, the same job could be claimed twice.','- **Itilize yon sèl tablo.** Si yon sit entènèt montre travay yo tou epi li kenbe pwòp demann li, de moun ka pran menm travay la.','- **Usa un solo tablero.** Si un sitio web también muestra los trabajos y lleva sus propias solicitudes, dos personas podrían tomar el mismo.'],
   ['- **A public repo is public.** Leave out customer data, keys and security problems.','- **Yon depo piblik, se piblik.** Pa mete done kliyan, kle ni pwoblèm sekirite.','- **Un repositorio público es público.** No pongas datos de clientes, claves ni problemas de seguridad.']]},
  {id:'token',ic:'lock',h:['Which GitHub token do I need?','Ki token GitHub mwen bezwen?','¿Qué token de GitHub necesito?'],b:[
   ['- **Just looking:** none, if the repo is public.','- **Pou gade sèlman:** okenn, si depo a piblik.','- **Solo mirar:** ninguno, si el repositorio es público.'],
   ['- **You own the repo:** a fine-grained token for that repo only, with Issues set to Read and write.','- **Depo a se pou ou:** yon token fine-grained pou depo sa a sèlman, ak Issues sou Read and write.','- **El repositorio es tuyo:** un token fine-grained solo para ese repositorio, con Issues en Read and write.'],
   ['- **On someone\'s team:** skip it. GitHub accepts only a classic token there, and that one can write to every public repo you can.','- **Ou nan ekip yon moun:** pase sou sa. GitHub aksepte sèlman yon token klasik la, epi li ka ekri nan tout depo piblik ou gen aksè.','- **Estás en el equipo de alguien:** no lo uses. GitHub solo acepta ahí un token clásico, que puede escribir en todos los repositorios públicos a los que tengas acceso.']]}]},
 {g:['Connections','Koneksyon','Conexiones'],t:[
  {id:'conn',ic:'plug',h:['What each connection does','Sa chak koneksyon fè','Qué hace cada conexión'],b:[
   ['- **Outbound webhooks:** Slack, Discord or your own server.','- **Webhooks ki sòti:** Slack, Discord oswa pwòp sèvè ou.','- **Webhooks salientes:** Slack, Discord o tu propio servidor.'],
   ['- **MCP servers and custom tools:** the AI asks before each call, unless you turn that off for read-only ones.','- **Sèvè MCP ak zouti pa ou:** AI a mande ou anvan chak apèl, sof si ou etenn sa pou sa ki sèlman li.','- **Servidores MCP y herramientas propias:** la IA pregunta antes de cada uso, salvo que lo apagues para las de solo lectura.'],
   ['- **Presets:** saved instructions with their own model, and optional JSON answers.','- **Prereglaj:** enstriksyon ou sere ak pwòp modèl yo, ak repons JSON si ou vle.','- **Ajustes guardados:** instrucciones con su propio modelo y respuestas JSON opcionales.'],
   ['- **Database and memory:** your own Supabase or Qdrant. Only the notes, tasks and chats you tick are sent.','- **Baz done ak memwa:** pwòp Supabase oswa Qdrant ou. Se sèlman nòt, travay ak chat ou tcheke yo ki voye.','- **Base de datos y memoria:** tu propio Supabase o Qdrant. Solo se envían las notas, tareas y chats que marques.']],
   go:[['Open Connections','Louvri Koneksyon','Abrir Conexiones'],()=>openSet('cx-mcp')]},
  {id:'hooks',ic:'send',h:['Webhooks and team news','Webhook ak nouvèl ekip la','Webhooks y novedades del equipo'],b:[
   ['Webhooks work, but **only while your app is open**, and only for what happens on your phone.','Webhook yo mache, men **sèlman pandan aplikasyon ou louvri**, epi sèlman pou sa ki rive sou telefòn ou.','Los webhooks funcionan, pero **solo con tu app abierta** y solo para lo que pasa en tu teléfono.'],
   ['For news about the whole team, connect Slack or Discord to the GitHub repo itself.','Pou nouvèl tout ekip la, konekte Slack oswa Discord ak depo GitHub la menm.','Para novedades de todo el equipo, conecta Slack o Discord al propio repositorio de GitHub.']],
   go:[['Outbound webhooks','Webhooks ki sòti','Webhooks salientes'],()=>openSet('cx-hooks')]},
  {id:'cors',ic:'info',h:['"Could not reach it"','"Nou pa ka jwenn li"','"No se pudo conectar"'],b:[
   ['- Check the address. It must start with https://.','- Verifye adrès la. Li dwe kòmanse ak https://.','- Revisa la dirección. Debe empezar con https://.'],
   ['- The server must allow web apps to call it (its CORS setting). If it isn\'t yours, you can\'t change that from here.','- Sèvè a dwe pèmèt aplikasyon web rele li (reglaj CORS li). Si se pa pou ou, ou pa ka chanje sa isit la.','- El servidor debe permitir que las apps web lo llamen (su ajuste CORS). Si no es tuyo, no puedes cambiarlo desde aquí.'],
   ['- **GitHub\'s hourly limit** means you refreshed many times without a token. Wait up to an hour.','- **Limit GitHub pou èdtan an** vle di ou rafrechi anpil fwa san token. Tann jiska inèdtan.','- **El límite por hora de GitHub** significa que actualizaste muchas veces sin token. Espera hasta una hora.']]}]},
 {g:['Privacy and backups','Vi prive ak sovgad','Privacidad y copias'],t:[
  {id:'privacy',ic:'lock',h:['Where your data lives','Ki kote done ou ye','Dónde están tus datos'],b:[
   ['Everything stays on this phone. There is no Wadner Labs server.','Tout bagay rete sou telefòn sa a. Pa gen sèvè Wadner Labs.','Todo se queda en este teléfono. No hay un servidor de Wadner Labs.'],
   ['When you ask the AI something, your question, attachments and the matching parts of your data go to the AI service you set up. Connections send only what you turned on.','Lè ou mande AI a yon bagay, kesyon ou, fichye yo ak pati nan done ou ki koresponn ale nan sèvis IA ou mete a. Koneksyon yo voye sèlman sa ou limen.','Cuando preguntas a la IA, tu pregunta, los adjuntos y las partes de tus datos que correspondan van al servicio de IA que configuraste. Las conexiones solo envían lo que activaste.'],
   ['**App lock** encrypts it all with a passcode, and Face ID if you want it. A forgotten passcode can\'t be recovered.','**Kadna aplikasyon** chifre tout bagay ak yon kòd, ak Face ID si ou vle. Si ou bliye kòd la, pa gen jan pou jwenn li.','**El bloqueo** cifra todo con un código, y Face ID si quieres. Un código olvidado no se puede recuperar.']],
   go:[['App lock','Kadna aplikasyon','Bloqueo de la app'],()=>openSet('lockcard')]},
  {id:'backup',ic:'save',h:['Back up, or move to a new phone','Fè yon sovgad, oswa chanje telefòn','Hacer una copia o cambiar de teléfono'],b:[
   ['1. In Settings → Back up, tap **Save a backup** and choose a password.','1. Nan Paramèt → Sovgad, peze **Fè yon sovgad** epi chwazi yon modpas.','1. En Ajustes → Copia de seguridad, toca **Hacer copia de seguridad** y elige una contraseña.'],
   ['2. Keep the file somewhere safe, such as iCloud Drive.','2. Kenbe fichye a yon kote ki an sekirite, tankou iCloud Drive.','2. Guarda el archivo en un lugar seguro, como iCloud Drive.'],
   ['3. On the new phone, install the app and tap **Restore a backup**.','3. Sou nouvo telefòn nan, enstale aplikasyon an epi peze **Retabli yon sovgad**.','3. En el teléfono nuevo, instala la app y toca **Restaurar una copia**.'],
   ['A backup holds your profile, notes, reminders, tasks and presets. It leaves out chats, your data file, keys and connections, so add those again.','Yon sovgad gen pwofil, nòt, rapèl, travay ak prereglaj ou. Li pa gen chat, fichye done, kle ni koneksyon, kidonk ajoute yo ankò.','Una copia lleva tu perfil, notas, recordatorios, tareas y ajustes guardados. No lleva chats, tu archivo de datos, claves ni conexiones, así que agrégalos otra vez.']],
   go:[['Back up','Sovgad','Copia de seguridad'],()=>openSet('backcard')]}]}];
const HT={title:['Help','Èd','Ayuda'],find:['Search help','Chèche nan èd la','Buscar en la ayuda'],none:['No help topics match. Try one word, such as jobs, backup or token.','Pa gen sijè ki koresponn. Eseye yon sèl mo, tankou travay, sovgad oswa token.','Ningún tema coincide. Prueba una palabra, como trabajos, copia o token.'],back:['Settings','Paramèt','Ajustes']};
const hx=a=>a[{en:0,ht:1,es:2}[lang()]||0]||a[0];
const hFold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’]/g,"'");
/* highlight inside text only, so markup is never touched; accents are ignored */
function hMark(root,T){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),N=[];let n;while((n=w.nextNode()))N.push(n);
  N.forEach(t=>{const s=t.data,f=[...s].map(c=>hFold(c)||c);if(f.join('').length!==s.length)return;const l=f.join('');let i=0;const out=document.createDocumentFragment();
    for(;;){let at=-1,len=0;for(const x of T){const k=l.indexOf(x,i);if(k>=0&&(at<0||k<at)){at=k;len=x.length;}}if(at<0)break;out.append(s.slice(i,at));const m=document.createElement('mark');m.textContent=s.slice(at,at+len);out.append(m);i=at+len;}
    if(i){out.append(s.slice(i));t.replaceWith(out);}});}
const helpText=()=>HELP.map(g=>g.t.map(t=>[...t.h,...t.b.flat()].join(' ')).join(' ')).join(' ');
function helpClose(){document.querySelectorAll('.helppage').forEach(p=>p.remove());if(!document.querySelector('.npage:not([hidden])'))document.body.classList.remove('npage-on');}
function openHelp(id){helpClose();const el=document.createElement('div');el.className='npage helppage';el.setAttribute('role','dialog');el.setAttribute('aria-label',hx(HT.title));el.setAttribute('translate','no');
  el.innerHTML=`<div class="np-top"><button class="np-back" type="button" data-back>${I('chevl','sm')}<span>${esc(hx(HT.back))}</span></button><span class="sp"></span></div>
    <div class="np-body"><h2 class="hp-t">${esc(hx(HT.title))}</h2><label class="search hp-s">${I('search','sm')}<input type="search" id="help-q" autocomplete="off" placeholder="${esc(hx(HT.find))}" aria-label="${esc(hx(HT.find))}"></label><p class="empty" id="help-none" role="status" hidden>${esc(hx(HT.none))}</p>
    ${HELP.map(g=>`<div class="sgroup"><div class="acc-group">${esc(hx(g.g))}</div><div class="accs">${g.t.map(t=>`<details class="acc" data-h="${t.id}"><summary><span class="acc-ic">${I(t.ic)}</span><b>${esc(hx(t.h))}</b><span class="acc-chev">${I('chevr','sm')}</span></summary><div class="acc-body"><div class="md hp-b"></div>${t.go?`<div class="row"><button type="button" class="btn sm" data-go>${esc(hx(t.go[0]))}</button></div>`:''}</div></details>`).join('')}</div></div>`).join('')}</div>`;
  document.body.appendChild(el);document.body.classList.add('npage-on');requestAnimationFrame(()=>el.classList.add('in'));el.querySelector('[data-back]').onclick=helpClose;
  const T=HELP.flatMap(g=>g.t),row=t=>el.querySelector(`[data-h="${t.id}"]`);
  T.forEach(t=>{const b=row(t).querySelector('[data-go]');if(b)b.onclick=()=>{helpClose();t.go[1]();};});
  const draw=()=>{const w=hFold(el.querySelector('#help-q').value).split(/\s+/).filter(Boolean);let any=false;
    T.forEach(t=>{const d=row(t),h=d.querySelector('summary b'),b=d.querySelector('.hp-b'),hay=hFold(hx(t.h)+' '+t.b.map(hx).join(' ')),hit=w.every(x=>hay.includes(x));d.hidden=!hit;any=any||hit;h.textContent=hx(t.h);b.innerHTML=md(t.b.map(hx).join('\n'));
      if(w.length){if(hit){hMark(h,w);hMark(b,w);if(!d.open){d.open=true;d.dataset.auto='1';}}}else if(d.dataset.auto){d.open=false;delete d.dataset.auto;}});
    el.querySelectorAll('.sgroup').forEach(g=>g.hidden=![...g.querySelectorAll('.acc')].some(d=>!d.hidden));el.querySelector('#help-none').hidden=any;};
  el.querySelector('#help-q').oninput=draw;draw();if(id){const d=el.querySelector(`[data-h="${id}"]`);if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:'start'}),220);}}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.helppage')&&!document.querySelector('.sheet-wrap'))helpClose();});
$('help-open').onclick=()=>openHelp();$('helprow').dataset.find=helpText();
document.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>openHelp(b.dataset.help));
