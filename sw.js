const CACHE='control-obra-shell-v4.13';
const SHELL=['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('control-obra-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 const scope=new URL(self.registration.scope);
 const allowed=SHELL.map(p=>new URL(p,scope).pathname);
 if(request.mode==='navigate'&&[scope.pathname,new URL('index.html',scope).pathname].includes(url.pathname)){
  event.respondWith(fetch(request).catch(()=>caches.match(new URL('index.html',scope).href)));return;
 }
 if(allowed.includes(url.pathname)){
  const canonical=new URL(url.pathname,self.location.origin).href;
  event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(canonical,copy)).catch(()=>{});}return response}).catch(()=>caches.match(canonical)));
 }
});
