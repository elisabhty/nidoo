// Un lien Google Maps ou Plans collé dans « Nouvelle envie » (Elisa, 16 déc. : « ça n'a pas récupéré les infos »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const { lieuDeLaCarte, lieuDansLaPage, estCarte, nomEtAdresse, genreDuLieu, memeLieu } = await loadTs('supabase/functions/lire-lien/lieuCarte.ts')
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
  globalThis.fetch = async (u) => { appels.push(String(u)); return reponse(String(u)) }
  try {
    const r = await build({ entryPoints: [resolve('supabase/functions/lire-lien/index.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', logLevel: 'silent', plugins: [{
      name: 'supabase-test',
      setup(b) { b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'supabase', namespace: 'mock' })); b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const createClient=()=>globalThis.__clientLienTest', loader: 'js' })) },
    }] })
    await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text + `\n// ${Math.random()}`).toString('base64'))
    const res = await handler(new Request('https://edge.example.com/lire-lien', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/json' }, body: JSON.stringify(corps) }))
    return { statut: res.status, r: await res.json(), appels, gardes }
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
  const x = await fonction((u) => u === COURT ? vers(TEN_BELLES) : u.startsWith('https://photon') ? photon(u) : u.startsWith('https://www.google.com/maps/') ? html(VIDE) : assert.fail(u), { url: COURT, mode: 'envie' })
  assert.equal(x.statut, 200)
  assert.deepEqual({ ...x.r, lien: '' }, { genre: 'resto', titre: 'Ten Belles - Paris 10', adresse: '10 Rue de la Grange aux Belles, 75010 Paris', prix: '', image: null, lien: '', site: 'maps.app.goo.gl', lat: 48.8735501, lon: 2.3648351, liste: [] })
  assert.ok(x.gardes[0].startsWith('envie3|'))
})
test('… même si Google demande le consentement, ou si la carte (Photon) ne répond pas', async () => {
  const consent = 'https://consent.google.com/m?continue=' + encodeURIComponent(TEN_BELLES)
  const x = await fonction((u) => u === COURT ? vers(consent) : u.startsWith('https://consent') ? new Response('', { status: 429 }) : new Response('', { status: 503 }), { url: COURT, mode: 'envie' })
  assert.equal(x.statut, 200)
  assert.equal(x.r.titre, 'Ten Belles - Paris 10')
  assert.equal(x.r.lat, 48.8735501)
  assert.equal(x.r.genre, 'rien')
})
test('… un lien Maps sans lieu : un message clair, pas une fiche vide', async () => {
  const x = await fonction((u) => u === COURT ? vers('https://www.google.com/maps/@48.1,2.1,12z') : html(VIDE), { url: COURT, mode: 'envie' })
  assert.deepEqual([x.statut, x.r.erreur, x.gardes.length], [422, 'carte', 0])
})
test('… dans le Fil, l’aperçu porte le nom du lieu, plus « Google Maps »', async () => {
  const x = await fonction((u) => u === COURT ? vers(TEN_BELLES) : html(VIDE), { url: COURT, mode: 'apercu' })
  assert.deepEqual([x.r.titre, x.r.auteur, x.r.image], ['Ten Belles - Paris 10', 'Google Maps', null])
})
