const C='braise-v8',F=['./','index.html','game.js','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('braise-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// réseau d'abord (mises à jour immédiates), cache si hors ligne ou réseau trop lent
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  const net=fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r});
  const old=()=>caches.match(e.request,{ignoreSearch:true});
  e.respondWith(Promise.race([net,new Promise((_,k)=>setTimeout(k,3000))]).catch(()=>old().then(r=>r||net)))});
