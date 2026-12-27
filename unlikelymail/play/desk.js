/* Runs the real game screen with no server. Every request goes to the page around it. */
(()=>{
const role=new URLSearchParams(location.search).get('desk')==='archivist'?'archivist':'clerk';
document.documentElement.dataset.desk=role;
const mem=new Map([
 ['unlikely-room','sample'],
 ['unlikely-sfx-settings','{"muted":true,"volume":0.55}'],
 ['sb-sample-auth-token',JSON.stringify({access_token:'x.e30.x',refresh_token:'x',token_type:'bearer',expires_in:9e8,expires_at:4e9,user:{id:role,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}})]]);
const store={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>{mem.set(k,String(v))},removeItem:k=>{mem.delete(k)},clear(){mem.clear()},key:i=>[...mem.keys()][i]??null,get length(){return mem.size}};
Object.defineProperty(window,'localStorage',{value:store,configurable:true});
const wait=new Map();let n=0,poke=null;
addEventListener('message',e=>{
 if(e.source!==parent||!e.data||e.data.um!==1)return;
 const d=e.data;
 if(d.changed){[0,60,240].forEach(ms=>setTimeout(()=>poke&&poke(),ms));return}
 if('sound' in d){const v=JSON.stringify({muted:!d.sound,volume:.55});mem.set('unlikely-sfx-settings',v);dispatchEvent(new StorageEvent('storage',{key:'unlikely-sfx-settings',newValue:v}));return}
 const w=wait.get(d.id);if(w){wait.delete(d.id);w(d)}
});
const ask=(name,args)=>new Promise(r=>{const id=++n;wait.set(id,r);parent.postMessage({um:1,id,desk:role,name,args},'*')});
const json=(b,s=200)=>new Response(s===204?null:JSON.stringify(b),{status:s,headers:{'content-type':'application/json'}});
const real=window.fetch.bind(window);
window.fetch=async(u,o={})=>{
 const url=String(u&&u.url||u);
 if(!url.startsWith('https://sample.invalid'))return real(u,o);
 const m=url.match(/\/rpc\/(\w+)/);if(!m)return json({});
 const a=await ask(m[1],JSON.parse(o.body||'{}'));
 return a.error?json({message:a.error,code:'P0001'},400):json(a.data??null);
};
window.WebSocket=class{static CONNECTING=0;static OPEN=1;static CLOSING=2;static CLOSED=3;constructor(){this.readyState=0}send(){}close(){this.readyState=3}addEventListener(){}removeEventListener(){}};
/* The game checks its server every four seconds. Keep that check, and also run it the moment something changes. */
const si=window.setInterval.bind(window);
window.setInterval=(f,ms,...a)=>{if(ms===4000)poke=f;return si(f,ms,...a)};
/* The last screen's button would lead back to a title screen that isn't here. Start a new shift instead. */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&/Back to the post office/.test(b.textContent)){e.preventDefault();e.stopPropagation();parent.postMessage({um:1,restart:1},'*')}},true);
/* On a narrow desk the chosen record opens under the list, so bring it into view. */
document.addEventListener('click',e=>{if(e.target.closest('.bench-directory-layout nav button'))setTimeout(()=>{const r=document.querySelector('.bench-record');if(r)scrollTo({top:r.getBoundingClientRect().top+scrollY-64,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},60)});
/* Go straight to the desk instead of the title screen. */
const seat=new MutationObserver(()=>{const b=[...document.querySelectorAll('.saved-session button')].find(x=>/Resume/.test(x.textContent));if(b){seat.disconnect();b.click()}});
document.addEventListener('DOMContentLoaded',()=>seat.observe(document.getElementById('root'),{childList:true,subtree:true}));
})();
