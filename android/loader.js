/* Only the locally signed APK supplies the household configuration and bundled fallback. */
(async function boot(config,spki,shipped){
 const base='https://raw.githubusercontent.com/sggmanufacturing/monthly-budget/main/';
 const slot='budget.releases.v1';
 const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 const encoder=new TextEncoder();
 const key=crypto.subtle.importKey('spki',decode(spki),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 async function trusted(r){
  if(!r||!Number.isSafeInteger(r.version)||r.version<1||!/^[a-f0-9]{64}$/.test(r.sha256))return false;
  const msg=encoder.encode('monthly-budget/2/'+r.version+'/'+r.sha256);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5',await key,decode(r.signature),msg);
 }
 async function valid(r){
  if(!await trusted(r)||typeof r.html!=='string')return false;
  const hash=await crypto.subtle.digest('SHA-256',encoder.encode(r.html));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===r.sha256;
 }
 async function get(path,tag){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
  try{
   const response=await fetch(base+path+'?v='+tag,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal});
   if(!response.ok)throw Error('Fetch failed');
   return await response.text();
  }finally{clearTimeout(timer)}
 }
 let current=shipped,staged=null,running=false,checking=false,ready=false,failed=0;
 const report=msg=>{const el=document.getElementById('versionInfo');if(el)el.textContent=msg};
 try{
  const saved=JSON.parse(localStorage.getItem(slot));
  failed=Number(localStorage.getItem(slot+'.failed'))||0;
  if(saved&&saved.version>shipped.version&&saved.version!==failed&&await valid(saved))current=saved;
 }catch{}
 let lastInput=0;
 function activate(){
  if(!staged||!running||!ready||document.hidden)return;
  if(!window.budgetRuntime.safeToReload?.()||Date.now()-lastInput<4000){
    report('Release '+staged.version+' is ready. Close settings to apply it automatically.');
    setTimeout(activate,1800);return;
  }
  location.reload();
 }
 async function check(manual=false){
  if(staged){report('Release '+staged.version+' is ready. Close settings to apply it.');return}
  if(checking){report('Checking for app updates…');return}
  checking=true;
  if(manual)report('Checking for app updates…');
  try{
   const r=JSON.parse(await get('release.json',manual?Date.now():Math.floor(Date.now()/300000)));
   if(!await trusted(r))throw Error('Invalid release');
   if(r.version<=current.version){
    if(manual)report('Up to date · Release '+current.version);
    return;
   }
   if(r.version===failed)throw Error('Previous launch failed');
   const next={...r,html:await get('web/index.html',r.sha256)};
   if(!await valid(next))throw Error('Invalid download');
   localStorage.setItem(slot,JSON.stringify(next));
   if(!running)current=next;
   else{staged=next;activate()}
  }catch{
   if(manual)report('Could not verify an update. Keeping release '+current.version+'. Try again later.');
  }finally{checking=false}
 }
 await Promise.race([check(),new Promise(resolve=>setTimeout(resolve,2000))]);
 running=true;
 window.budgetRuntime={...config,version:current.version,check,ready(){ready=true}};
 document.open();
 const names={memberA:config.members[0],memberB:config.members[1]};
 for(const [id,name] of Object.entries(names))names['M'+id.slice(1)]=name[0].toUpperCase()+name.slice(1);
 document.write(current.html.replace(/[Mm]ember[AB]/g,k=>names[k]));
 document.close();
 if(!ready&&current.version!==shipped.version){
   localStorage.setItem(slot+'.failed',String(current.version));location.reload();return;
 }
 for(const name of ['pointerdown','input','keydown','scroll'])document.addEventListener(name,()=>{lastInput=Date.now()},{passive:true,capture:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(staged)activate();else check()}});
 window.addEventListener('online',()=>check());
 setInterval(()=>{if(!document.hidden)check()},300000);
})(RUNTIME_CONFIG,PINNED_KEY,BUNDLED_RELEASE);
