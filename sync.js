/* Keeps the notebook the same on all of Nouf's devices, through her own Supabase project (config.js).
   The notebook already knows how to merge two devices; it asks for a store through window.claude.use.
   This file is that store: one table, one row per document, each person sees only their own rows. */
/* A notebook left open for days picks up a new version by itself, when it comes back to the front and nobody is typing. */
(()=>{const me=(document.currentScript?.src.match(/v=(\d+)/)||[])[1];if(!me)return;let at=Date.now();
document.addEventListener('visibilitychange',async()=>{if(document.hidden||Date.now()-at<6e4)return;at=Date.now();
 try{const v=(await(await fetch('version.txt',{cache:'no-store'})).text()).trim();if(/^\d+$/.test(v)&&+v>+me&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'')&&!document.getElementById('sy'))location.reload()}catch(_){}})})();
(()=>{
const C=window.DAFTAR_SYNC||{};if(window.claude||!C.url||!C.key)return;
const U=C.url.replace(/\/+$/,''),AK='daftar2027-auth',T=U+'/rest/v1/daftar_docs';
let ses=null;try{ses=JSON.parse(localStorage.getItem(AK))}catch(_){}
const keep=()=>{try{ses?localStorage.setItem(AK,JSON.stringify(ses)):localStorage.removeItem(AK)}catch(_){}};
const err=(code,m)=>Object.assign(new Error(m||code),{code});
async function auth(grant,body){const r=await fetch(U+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw err(r.status===400||r.status===401||r.status===403?'denied':'net',d.error_code);
 ses={at:d.access_token,rt:d.refresh_token,exp:Date.now()+d.expires_in*1e3,uid:d.user.id,mail:d.user.email};keep()}
/* a friend makes her own account; the project must have "Confirm email" off, otherwise there is no session yet */
async function signup(body){const r=await fetch(U+'/auth/v1/signup',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw err(d.error_code||d.code||'net');if(!d.access_token)throw err('confirm');
 ses={at:d.access_token,rt:d.refresh_token,exp:Date.now()+d.expires_in*1e3,uid:d.user.id,mail:d.user.email};keep()}
let ref=null;const token=async force=>{if(!ses)throw err('denied');if(force||ses.exp-Date.now()<9e4)await(ref??=auth('refresh_token',{refresh_token:ses.rt}).catch(e=>{if(e.code==='denied'){ses=null;keep();ask('انتهى الدخول، سجلي مرة ثانية')}throw e}).finally(()=>ref=null));return ses.at};
async function api(url,o={},again){const t=await token(again);const r=await fetch(url,{cache:'no-store',...o,headers:{apikey:C.key,Authorization:'Bearer '+t,'Content-Type':'application/json',...o.headers}});
 if(r.status===401&&!again)return api(url,o,true);if(r.status===409)throw err('conflict');if(!r.ok)throw err('net',String(r.status));return r.json()}

/* rev = the version of each document that the notebook has already taken in; a write against an older one is refused and merged first */
const rev={};let gen=0,cb=null,first=true,busy=false;
const snap=rows=>({empty:!rows.length,docs:rows.map(x=>({id:x.id,data(){rev[x.id]=x.rev;return{j:x.j}}})),metadata:{fromCache:false,hasPendingWrites:false}});
async function read(){for(;;){const g=gen,rows=await api(T+'?select=id,j,rev&order=id');if(g===gen&&!(g&1))return rows;await new Promise(r=>setTimeout(r,150))}}
async function poll(force){if(!cb||busy||document.hidden&&!force)return;busy=true;
 try{const h=JSON.stringify((await api(T+'?select=id,rev&order=id')).map(x=>[x.id,x.rev]));
  const mine=JSON.stringify(Object.keys(rev).sort().map(k=>[k,rev[k]]));
  if(force||first||h!==mine){const rows=await read();first=false;cb(snap(rows))}}catch(_){}finally{busy=false}}
const col={get:async()=>snap(await read()),
 onSnapshot(f){cb=f;poll(true);setInterval(poll,6000);addEventListener('online',()=>poll());addEventListener('focus',()=>poll());document.addEventListener('visibilitychange',()=>poll())},
 doc:id=>({async set({j}){gen++;try{const b=JSON.stringify(id in rev?{j,rev:rev[id]+1}:{id,j,rev:1}),o={body:b,keepalive:b.length<2e4,headers:{Prefer:'return=representation'}};
   const r=await(id in rev?api(`${T}?id=eq.${encodeURIComponent(id)}&rev=eq.${rev[id]}&select=rev`,{method:'PATCH',...o}):api(T+'?select=rev',{method:'POST',...o}));
   if(!r.length)throw err('conflict');rev[id]=r[0].rev}catch(e){if(e.code==='conflict')setTimeout(()=>poll(true),60);throw e}finally{gen++}}})};
if(ses)window.claude={use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>ses?ses.uid:null}:null};

/* sign-in card, and one line in the notebook's settings */
const st=document.createElement('style');st.textContent=`#sy{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#1a0a0c99;padding:16px}#sy form{width:min(380px,100%);background:#fdf8ec;color:#2f2419;border-radius:4px;padding:22px;box-shadow:0 20px 50px #0008;direction:rtl}#sy h2{margin:0 0 4px;font-size:21px}#sy p{margin:0 0 10px;font-size:15px}#sy label{display:block;font-weight:600;font-size:15px;margin-top:10px}#sy input{width:100%;box-sizing:border-box;height:46px;border:0;border-bottom:1.5px solid #7a8fb8;background:none;font:inherit;font-size:17px;direction:ltr;text-align:left;color:inherit}#sy button{width:100%;min-height:46px;margin-top:14px;border:0;border-radius:3px;background:#3a2c22;color:#fff;font:inherit;font-weight:600}#sy .nw{text-decoration:underline;text-underline-offset:5px}#sy button+button{background:none;color:#5d4a3a;margin-top:4px}#sy .e{color:#a3242b;min-height:22px;margin:10px 0 0}#sl2{display:block;width:100%;min-height:44px;border:0;background:none;color:#7a1730;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:5px}`;document.head.append(st);
const TXT='للي عندها حساب. بدون حساب اضغطي «بعدين»، والكتابة تنحفظ بهالجهاز.',MSG={user_already_exists:'هالإيميل له حساب من قبل، اضغطي «عندي حساب من قبل»',email_exists:'هالإيميل له حساب من قبل، اضغطي «عندي حساب من قبل»',weak_password:'كلمة السر لازم ٦ حروف أو أكثر',email_address_invalid:'الإيميل مو مضبوط، تأكدي منه',validation_failed:'الإيميل مو مضبوط، تأكدي منه',confirm:'الحساب يبيله تفعيل من نوف. كلميها وبعدها سجلي دخول',email_address_not_authorized:'التسجيل مقفول الحين، كلمي نوف',signup_disabled:'التسجيل مقفول الحين، كلمي نوف',over_email_send_rate_limit:'التسجيل مقفول الحين، كلمي نوف',over_request_rate_limit:'محاولات وايد، انتظري شوي وجربي'};
function ask(msg){if(document.getElementById('sy'))return;const d=document.createElement('div');d.id='sy';d.innerHTML=`<form><h2>اربطي أجهزتج</h2><p>${TXT}</p><label for="sm">الإيميل</label><input id="sm" type="email" autocomplete="username" required><label for="sp">كلمة السر</label><input id="sp" type="password" autocomplete="current-password" required><p class="e" role="alert"></p><button>دخول</button><button type="button" class="nw">أول مرة؟ سوي حساب يديد</button><button type="button">بعدين</button></form>`;
 const f=d.firstChild,e=f.querySelector('.e'),[go,nw,no]=f.querySelectorAll('button');let mk=false;nw.onclick=()=>{mk=!mk;f.querySelector('h2').textContent=mk?'حساب يديد':'اربطي أجهزتج';f.querySelector('h2+p').textContent=mk?'اكتبي إيميلج واختاري كلمة سر ٦ حروف أو أكثر، واحفظيها عندج. واللي كتبتيه بالدفتر يتم موجود.':TXT;go.textContent=mk?'سوي الحساب':'دخول';nw.textContent=mk?'عندي حساب من قبل':'أول مرة؟ سوي حساب يديد';f.sp.autocomplete=mk?'new-password':'current-password';e.textContent=''};e.textContent=msg||'';no.onclick=()=>{try{localStorage.setItem('sy-later','1')}catch(_){}d.remove()};for(const k of['keydown','click','input','pointerdown'])d.addEventListener(k,x=>x.stopPropagation());
 f.onsubmit=async x=>{x.preventDefault();go.disabled=true;e.textContent='';let old=null;try{old=localStorage.getItem('daftar2027-uid')}catch(_){}
  try{const who={email:f.sm.value.trim(),password:f.sp.value};await(mk?signup(who):auth('password',who));try{if(old!==ses.uid)Object.keys(localStorage).filter(k=>/^daftar2027.*b$/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.setItem('daftar2027-uid',ses.uid)}catch(_){}location.reload()}
  catch(q){e.textContent=MSG[q.code]||(q.code==='denied')?MSG[q.code]||'الإيميل أو كلمة السر غلط':'ما قدرنا نوصل، تأكدي من النت وجربي مرة ثانية';go.disabled=false}};document.body.append(d)}
addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.type='button';b.id='sl2';b.textContent=ses?'الأجهزة متصلة، تسجيل خروج':'اربطي أجهزتج';b.onclick=()=>{if(!ses){ask();return}if(b.dataset.s){ses=null;keep();location.reload()}else{b.dataset.s=1;b.textContent='اضغطي مرة ثانية لتسجيل الخروج'}};
 (document.querySelector('.bk2')||document.getElementById('me')).insertAdjacentElement(document.querySelector('.bk2')?'afterend':'beforeend',b);let l=0;try{l=localStorage.getItem('sy-later')}catch(_){}if(!ses&&!l)ask()});
})();
