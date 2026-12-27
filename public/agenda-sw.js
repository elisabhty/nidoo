// Fabrique, sur le téléphone, le fichier de tout l'agenda demandé par agenda.html (adresse ./agenda-ics/agenda.ics?d=…).
// Safari reçoit ainsi un vrai fichier calendrier et propose « Tout ajouter ». Rien ne part sur le réseau.
self.addEventListener('install', function () { self.skipWaiting() })
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()) })
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url)
  if (u.pathname.indexOf('/agenda-ics/') < 0) return
  var d = u.searchParams.get('d')
  if (!d) return
  try {
    var b = atob(d.replace(/-/g, '+').replace(/_/g, '/'))
    var o = new Uint8Array(b.length)
    for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i)
    var tetes = { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' } }
    // compressé (1f 8b) : on l'ouvre d'abord
    if (o[0] === 0x1f && o[1] === 0x8b) e.respondWith(new Response(new Response(o).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (x) { return new Response(x, tetes) }))
    else e.respondWith(new Response(o, tetes))
  } catch (err) {
    // illisible : on répond ici même, pour que la demande (l'agenda est dans son adresse) ne parte jamais sur le réseau
    e.respondWith(new Response('', { status: 400 }))
  }
})
