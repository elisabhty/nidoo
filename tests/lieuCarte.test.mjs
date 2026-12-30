// Un lien Google Maps ou Plans collé dans « Nouvelle envie » (Elisa, 16 déc. : « ça n'a pas récupéré les infos »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const { lectureDe } = await loadTs('src/lib/lecture/lien.ts')
const { lieuDeLaCarte, lieuDansLaPage, estCarte, nomEtAdresse, genreDuLieu, memeLieu, repereGoogle, carteIntegree, lieuDuRepere, pointDuRepere } = await loadTs('supabase/functions/lire-lien/lieuCarte.ts')
const lire = (u) => lieuDeLaCarte(new URL(u))
// là où mène vraiment un lien court partagé (relevé le 16 déc. 2026)
const TEN_BELLES = 'https://www.google.com/maps/place/Ten+Belles+-+Paris+10/@48.8735501,2.3648351,15z/data=!4m6!3m5!1s0x47e66e0b09ebf017:0x74d352a02b28cf83!8m2!3d48.8735501!4d2.3648351!16s%2Fg%2F11h0cq54d?entry=tts&ictx=111&sa=X&ved=1t%3A2428'

test('le nom, l’adresse et le point se lisent dans l’adresse du lieu', () => {
  assert.deepEqual(lire(TEN_BELLES), { titre: 'Ten Belles - Paris 10', adresse: '', lat: 48.8735501, lon: 2.3648351 })
  assert.deepEqual(lire('https://www.google.com/maps/place/Le+Petit+Cambodge,+20+Rue+Alibert,+75010+Paris,+France/data=!4m2!3m1!1s0x47e66e0:0x1'), { titre: 'Le Petit Cambodge', adresse: '20 Rue Alibert, 75010 Paris', lat: null, lon: null })
  assert.deepEqual(lire('https://maps.google.com/?q=Mus%C3%A9e+d%27Orsay,+Esplanade+Val%C3%A9ry+Giscard+d%27Estaing,+75007+Paris&ftid=0x0:0x1&entry=gps'), { titre: 'Musée d\'Orsay', adresse: 'Esplanade Valéry Giscard d\'Estaing, 75007 Paris', lat: null, lon: null })
  // l'épingle du lieu passe avant le centre de la carte
  assert.equal(lire('https://www.google.fr/maps/place/Zoo/@48.1,2.1,12z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d48.83!4d2.41').lat, 48.83)
  // la page de consentement de Google garde l'adresse du lieu
  assert.equal(lire('https://consent.google.com/m?continue=' + encodeURIComponent(TEN_BELLES) + '&gl=FR').titre, 'Ten Belles - Paris 10')
  // un itinéraire : sa destination
  assert.equal(lire('https://www.google.com/maps/dir/Ma+Position/Parc+Ast%C3%A9rix,+60128+Plailly/@49.1,2.5,11z/data=!3m1').titre, 'Parc Astérix')
  assert.deepEqual(lire('https://maps.apple.com/place?address=57%20Rue%20Cuvier,%2075005%20Paris,%20France&coordinate=48.8437,2.3596&name=Jardin%20des%20Plantes&place-id=I1'), { titre: 'Jardin des Plantes', adresse: '57 Rue Cuvier, 75005 Paris', lat: 48.8437, lon: 2.3596 })
  // un point sans nom
  assert.deepEqual(lire('https://www.google.com/maps/search/48.87355,+2.36483?entry=tts'), { titre: '', adresse: '', lat: 48.87355, lon: 2.36483 })
})
test('ce qui n’est pas un lieu ne rend rien', () => {
  for (const u of ['https://maps.app.goo.gl/R7KqgiwarAjE6a7s5', 'https://www.google.com/maps/@48.1,2.1,12z', 'https://www.google.com/search?q=pizza', 'https://google.evil.com/maps/place/Piege/', 'https://www.tiktok.com/@a/video/1']) assert.equal(lire(u), null, u)
  assert.equal(estCarte(new URL('https://maps.app.goo.gl/R7KqgiwarAjE6a7s5')), true)
  assert.equal(estCarte(new URL('https://www.google.com/search?q=maps')), false)
  assert.equal(lieuDansLaPage('<a href="https:\\/\\/www.google.com\\/maps\\/place\\/Ten+Belles\\/@48.87,2.36,15z\\/data=!3d48.87!4d2.36">').titre, 'Ten Belles')
  assert.equal(lieuDansLaPage('<title>Google Maps</title>'), null)
})
test('une adresse seule n’est pas un nom ; un nom qui commence par un chiffre en est un', () => {
  assert.deepEqual(nomEtAdresse('18 Rue Paul Bert, 75011 Paris'), { titre: '', adresse: '18 Rue Paul Bert, 75011 Paris' })
  assert.deepEqual(nomEtAdresse('52 Martinis, 25 Rue Notre-Dame, 75002 Paris'), { titre: '52 Martinis', adresse: '25 Rue Notre-Dame, 75002 Paris' })
  assert.equal(nomEtAdresse('48°52\'24.8"N 2°21\'53.4"E').titre, '')
})
test('où manger, ou à faire', () => {
  assert.equal(genreDuLieu(['Ten Belles'], 'amenity', 'cafe'), 'resto')
  assert.equal(genreDuLieu(['Orsay'], 'tourism', 'museum'), 'lieu')
  assert.equal(genreDuLieu(['Pizzeria Mamma Rosa']), 'resto')
  assert.equal(genreDuLieu(['Musée d’Orsay']), 'lieu')
  for (const t of ['Café de la Place', 'Le Grand Café', 'Salon de thé Léa', 'Bar à vins Paul', 'Crêperie Ty Breizh', 'La Pizzéria']) assert.equal(genreDuLieu([t]), 'resto', t)
  for (const t of ['Église Saint-Spire', 'Forêt de Sénart', 'Cinéma Arcel']) assert.equal(genreDuLieu([t]), 'lieu', t)
  assert.equal(genreDuLieu(['Barbara', 'Lacoste']), null)
  assert.equal(genreDuLieu(['Chez Lulu']), null)
  const t = (name, lon, lat) => ({ properties: { name, osm_key: 'amenity', osm_value: 'cafe', housenumber: '10', street: 'Rue de la Grange aux Belles', postcode: '75010', city: 'Paris' }, geometry: { coordinates: [lon, lat] } })
  // le même nom, mais à l'autre bout de la ville : ce n'est pas lui
  assert.equal(memeLieu([t('Ten Belles', 2.40, 48.85)], 'Ten Belles - Paris 10', { lat: 48.87355, lon: 2.36483 }), null)
  assert.equal(memeLieu([t('Ten Belles', 2.3649, 48.8735)], 'Ten Belles - Paris 10', { lat: 48.87355, lon: 2.36483 }).adresse, '10 Rue de la Grange aux Belles, 75010 Paris')
})

async function fonction(reponse, corps) {
  const ancien = globalThis.fetch
  let handler
  const appels = [], gardes = []
  globalThis.__clientLienTest = {
    auth: { getUser: async () => ({ data: { user: { id: 'test' } } }) }, rpc: async () => ({ data: null }),
    from: () => ({ select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null }), gte: async () => ({ count: 0 }), insert: async () => ({}), upsert: async (x) => (gardes.push(x.cle), {}) }),
  }
  globalThis.Deno = { env: { get: () => undefined }, serve: (f) => { handler = f } }
  globalThis.fetch = async (u, o) => { appels.push(String(u)); return reponse(String(u), o?.headers?.['user-agent'] ?? '') }
  try {
    const r = await build({ entryPoints: [resolve('supabase/functions/lire-lien/index.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', logLevel: 'silent', plugins: [{
      name: 'supabase-test',
      setup(b) { b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'supabase', namespace: 'mock' })); b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const createClient=()=>globalThis.__clientLienTest', loader: 'js' })) },
    }] })
    await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text + `\n// ${Math.random()}`).toString('base64'))
    const res = await handler(new Request('https://edge.example.com/lire-lien', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/json' }, body: JSON.stringify(corps) }))
    const lu = await res.json()
    return { statut: res.status, r: lu.carte ?? lu, appels, gardes }
  } finally {
    globalThis.fetch = ancien
    delete globalThis.Deno
    delete globalThis.__clientLienTest
  }
}
const COURT = 'https://maps.app.goo.gl/R7KqgiwarAjE6a7s5'
const VIDE = '<html><head><title>Google Maps</title><meta property="og:image" content="https://maps.gstatic.com/logo.png"></head></html>'
const vers = (u) => new Response(null, { status: 302, headers: { location: u } })
const html = (t) => new Response(t, { headers: { 'content-type': 'text/html' } })
const photon = (u) => Response.json({ features: u.includes('/reverse')
  ? [{ properties: { osm_key: 'building', housenumber: '10', street: 'Rue de la Grange aux Belles', postcode: '75010', city: 'Paris' }, geometry: { coordinates: [2.3648, 48.8735] } }]
  : [{ properties: { name: 'Ten Belles', osm_key: 'amenity', osm_value: 'cafe', street: 'Rue de la Grange aux Belles', housenumber: '10', postcode: '75010', city: 'Paris' }, geometry: { coordinates: [2.3649, 48.8735] } }] })

test('la fonction lire-lien : un lien court Maps donne le nom, la rue, le point et le genre, sans le logo', async () => {
  const x = await fonction((u) => u === COURT ? vers(TEN_BELLES) : u.startsWith('https://photon') ? photon(u) : u.startsWith('https://www.google.com/maps/') ? html(VIDE) : assert.fail(u), { url: COURT, mode: 'texte' })
  assert.equal(x.statut, 200)
  assert.deepEqual({ ...x.r, lien: '' }, { genre: 'resto', titre: 'Ten Belles - Paris 10', adresse: '10 Rue de la Grange aux Belles, 75010 Paris', prix: '', image: null, lien: '', site: 'maps.app.goo.gl', lat: 48.8735501, lon: 2.3648351, liste: [] })
  assert.ok(x.gardes[0].startsWith('texte3|'))
})
test('… même si Google demande le consentement, ou si la carte (Photon) ne répond pas', async () => {
  const consent = 'https://consent.google.com/m?continue=' + encodeURIComponent(TEN_BELLES)
  const x = await fonction((u) => u === COURT ? vers(consent) : u.startsWith('https://consent') ? new Response('', { status: 429 }) : new Response('', { status: 503 }), { url: COURT, mode: 'texte' })
  assert.equal(x.statut, 200)
  assert.equal(x.r.titre, 'Ten Belles - Paris 10')
  assert.equal(x.r.lat, 48.8735501)
  assert.equal(x.r.genre, 'rien')
})
test('… un lien Maps sans lieu : un message clair, pas une fiche vide', async () => {
  const x = await fonction((u) => u === COURT ? vers('https://www.google.com/maps/@48.1,2.1,12z') : html(VIDE), { url: COURT, mode: 'texte' })
  assert.deepEqual([x.statut, x.r.erreur, x.gardes.length], [422, 'carte', 0])
})
test('… dans le Fil, l’aperçu porte le nom du lieu, plus « Google Maps »', async () => {
  const x = await fonction((u) => u === COURT ? vers(TEN_BELLES) : html(VIDE), { url: COURT, mode: 'apercu' })
  assert.deepEqual([x.r.titre, x.r.auteur, x.r.image], ['Ten Belles - Paris 10', 'Google Maps', null])
})

// ───── Les deux liens d'Elisa (16 et 17 déc.), avec les adresses où Google les envoie vraiment ─────
const CAFE = 'https://maps.app.goo.gl/PeuShxwYzhQqJmyG6?g_st=ic'
const CAFE_OU = 'https://www.google.com/maps?ftid=0x47e5e7301e4ac8bd:0x147b0a7b945247b&entry=gps&shh=CAE&lucs=,94231188,100821559&g_ep=CAISEjI2&skid=e67a0a16&g_st=ic'
const EIFFEL = 'https://maps.app.goo.gl/LK4twiGpedGWkCdZ8?g_st=ic'
const EIFFEL_OU = 'https://www.google.com/maps?q=Tour+Eiffel,+Av.+Gustave+Eiffel,+75007+Paris&ftid=0x47e66e2964e34e2d:0x8ddca9ee380ef7e0&entry=gps&shh=CAE&g_st=ic&ucbcb=1'
const INTEGREE = `<script>function onEmbedLoad() {initEmbed([null,null,[[["0x47e5e7301e4ac8bd:0x147b0a7b945247b","Café de la Place, 3 Pl. Léon Casse, 91100 Corbeil-Essonnes, France",[48.6035762,2.4686501],"92236551798727803"],"Café de la Place",["3 Pl. Léon Casse","91100 Corbeil-Essonnes, France"],4,"94 avis"]]]);}</script>`
const iphone = (ua) => /iPhone/.test(ua)
// Google comme il est : l'adresse seulement pour un iPhone, une page vide pour un ordinateur
const google = (court, ou, { integree = VIDE, apercu = VIDE } = {}) => (u, ua) => {
  if (u === court) return iphone(ua) ? vers(ou) : html(/facebook/.test(ua) ? apercu : VIDE)
  if (u.includes('output=embed')) return vers('https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s92236551798727803!3m1!1sfr!5m1!1sfr')
  if (u.startsWith('https://www.google.com/maps/embed')) return html(integree)
  if (u.startsWith('https://www.google.com/maps')) return html(VIDE)
  if (u.includes('photon') && u.includes('/reverse')) return Response.json({ features: [{ properties: { osm_key: 'building', housenumber: '3', street: 'Place Léon Cassé', postcode: '91100', city: 'Corbeil-Essonnes' }, geometry: { coordinates: [2.4686, 48.6036] } }] })
  // des « Café de la Place », il y en a partout : celui de Lyon ne doit pas prendre la place de celui de Corbeil
  if (u.includes('photon')) return Response.json({ features: [{ properties: { name: 'Café de la Place', osm_key: 'amenity', osm_value: 'cafe', street: 'Place Bellecour', postcode: '69002', city: 'Lyon' }, geometry: { coordinates: [4.83, 45.75] } }] })
  return assert.fail(u)
}
test('l’identifiant d’un lieu Google : le trouver, sa carte à intégrer, la ville où il est', () => {
  const r = repereGoogle(new URL(CAFE_OU))
  assert.equal(r, '0x47e5e7301e4ac8bd:0x147b0a7b945247b')
  assert.equal(repereGoogle(new URL('https://consent.google.com/m?continue=' + encodeURIComponent(CAFE_OU.replace(':0x', '%3A0x')))), r)
  assert.equal(repereGoogle(new URL(CAFE)), null)
  // (le numéro que Google donne lui-même au café)
  assert.equal(carteIntegree(r).searchParams.get('cid'), '92236551798727803')
  // son « plus code » : JF39+CC Corbeil-Essonnes, soit 48,6035 ; 2,4685
  const p = pointDuRepere(r)
  assert.ok(Math.abs(p.lat - 48.6036) < 0.0003 && Math.abs(p.lon - 2.4686) < 0.0003, JSON.stringify(p))
})
test('le nom et l’adresse écrits à côté de l’identifiant ; rien d’inventé quand ils n’y sont pas', () => {
  const r = repereGoogle(new URL(CAFE_OU))
  const attendu = { titre: 'Café de la Place', adresse: '3 Pl. Léon Casse, 91100 Corbeil-Essonnes', lat: 48.6035762, lon: 2.4686501 }
  assert.deepEqual(lieuDuRepere(INTEGREE, r), attendu)
  // la même chose, dans une chaîne de JavaScript, ou sans la suite
  assert.deepEqual(lieuDuRepere(INTEGREE.replace(/"/g, '\\"'), r), attendu)
  assert.deepEqual(lieuDuRepere('[["0x47e5e7301e4ac8bd:0x147b0a7b945247b","Café de la Place, 3 Pl. Léon Casse, 91100 Corbeil-Essonnes, France",[48.6035762,2.4686501],"92236551798727803"]]', r), attendu)
  // un nom qui contient une virgule reste entier
  assert.equal(lieuDuRepere('["0x1:0x2","Chez Léa, Paul et Cie, 2 Rue X, 75001 Paris",[48.1,2.1],"2"],"Chez Léa, Paul et Cie",["2 Rue X","75001 Paris"]', '0x1:0x2').titre, 'Chez Léa, Paul et Cie')
  for (const h of [VIDE, '["0x1:0x3","Un autre lieu, Paris",[48.1,2.1],"3"]', '"0x47e5e7301e4ac8bd:0x147b0a7b945247b","https://lh5.googleusercontent.com/p/x"']) assert.equal(lieuDuRepere(h, r), null)
})
test('le lien du 17 déc. (un café, sans nom dans l’adresse) : le nom, la rue, le point, un resto', async () => {
  const x = await fonction(google(CAFE, CAFE_OU, { integree: INTEGREE }), { url: CAFE, mode: 'texte' })
  assert.equal(x.statut, 200)
  assert.deepEqual({ ...x.r, lien: '' }, { genre: 'resto', titre: 'Café de la Place', adresse: '3 Pl. Léon Casse, 91100 Corbeil-Essonnes', prix: '', image: null, lien: '', site: 'maps.app.goo.gl', lat: 48.6035762, lon: 2.4686501, liste: [] })
})
test('… si seul l’aperçu du lien se présente, c’est lui qu’on lit (et pas le café du même nom à Lyon)', async () => {
  const x = await fonction(google(CAFE, CAFE_OU, { apercu: '<meta property="og:title" content="Café de la Place · 3 Pl. Léon Casse, 91100 Corbeil-Essonnes, France"><meta property="og:description" content="★★★★☆ · Café"><meta property="og:image" content="https://maps.google.com/maps/api/staticmap?center=1">' }), { url: CAFE, mode: 'texte' })
  assert.deepEqual([x.r.titre, x.r.adresse, x.r.genre, x.r.image, x.r.lat, x.r.lon], ['Café de la Place', '3 Pl. Léon Casse, 91100 Corbeil-Essonnes', 'resto', null, null, null])
  assert.ok(!x.appels.some((u) => u.includes('embed')))
})
test('… si Google ne dit rien du tout, la ville au moins, sans inventer la rue ni le nom', async () => {
  const x = await fonction(google(CAFE, CAFE_OU), { url: CAFE, mode: 'texte' })
  assert.deepEqual([x.statut, x.r.titre, x.r.adresse, x.r.genre, x.r.lat, x.gardes.length], [200, '', '91100 Corbeil-Essonnes', 'rien', null, 0])
})
test('le lien du 16 déc. (la Tour Eiffel) : Google ne le lit qu’à un iPhone, une page vide à un ordinateur', async () => {
  const x = await fonction(google(EIFFEL, EIFFEL_OU), { url: EIFFEL, mode: 'texte' })
  assert.deepEqual([x.statut, x.r.titre, x.r.adresse], [200, 'Tour Eiffel', 'Av. Gustave Eiffel, 75007 Paris'])
  const a = await fonction(google(EIFFEL, EIFFEL_OU), { url: EIFFEL, mode: 'apercu' })
  assert.deepEqual([a.r.titre, a.r.auteur], ['Tour Eiffel', 'Google Maps'])
})
test('un lieu collé dans une liste de cadeaux : son nom', async () => {
  const x = await fonction(google(CAFE, CAFE_OU, { integree: INTEGREE }), { url: CAFE, mode: 'texte' })
  const l = lectureDe({ carte: x.r }, 'wishlist')
  assert.deepEqual([x.statut, l.pour, l.cadeaux], [200, 'wishlist', [{ nom: 'Café de la Place', prix: '' }]])
})
