// Service worker Sentinel : met en cache les fichiers statiques et affiche une page hors ligne.
// Les pages et les données restent toujours servies en direct par le réseau.
const CACHE='sentinel-v2'
// En développement local, aucun cache : les fichiers changent sans changer de nom
const DEV=self.location.hostname==='localhost'||self.location.hostname==='127.0.0.1'
const OFFLINE='/offline.html'
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll([OFFLINE,'/icons/icon-192.png','/icons/icon-512.png'])).then(()=>self.skipWaiting()))})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',e=>{
  const req=e.request
  if(req.method!=='GET')return
  const url=new URL(req.url)
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
  // Navigation : toujours le réseau, page hors ligne seulement en cas de coupure
  if(req.mode==='navigate'){e.respondWith(fetch(req).catch(()=>caches.match(OFFLINE)));return}
  // Fichiers statiques versionnés : cache d'abord
  if(!DEV&&(url.pathname.startsWith('/_next/static/')||url.pathname.startsWith('/icons/')||url.pathname.startsWith('/illustrations/'))){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})))
  }
})
