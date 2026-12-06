/* Offline support for the Pawi's Ocean Cleanup app. Network first, so updates show up right away. */
const CACHE='pawi-game-v1';
const FILES=[
 'app.html','manifest.webmanifest','css/styles.css','js/game.js','sections/game.html',
 'assets/images/pawi.png','assets/images/turtle-brown.png','assets/images/pawi-wave.png',
 'assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/apple-touch-icon.png'
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(res=>{
  if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
  return res;
 }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
