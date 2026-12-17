import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// « Y aller avec Waze » sans Waze : l'App Store, pas le site (Elisa, 17 déc.)
const { APPLIS, ouvrirOuTelecharger } = await loadTs('src/lib/applisCartes.ts')
const appli = (cle) => APPLIS.find((a) => a.cle === cle)

/** Un iPhone : `devant` ms après l'appel, l'appli passe devant (jamais, si elle n'est pas installée). */
function iphone({ devant = null } = {}) {
  const ecoutes = new Set()
  const doc = { hidden: false, addEventListener: (_n, f) => ecoutes.add(f), removeEventListener: (_n, f) => ecoutes.delete(f) }
  const appels = []
  const cacher = (h) => ((doc.hidden = h), ecoutes.forEach((f) => f()))
  return {
    appels, cacher, ecoutes,
    document: doc,
    setTimeout: (f, ms) => setTimeout(f, ms),
    open: (url) => (appels.push(url), devant !== null && setTimeout(() => cacher(true), devant), null),
    location: { set href(u) { appels.push(u) } },
  }
}

test('Waze absent : sa page de l’App Store s’ouvre, une seule fois', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const f = iphone()
  const p = ouvrirOuTelecharger('waze://?q=Paris', appli('waze').native.store, f)
  assert.deepEqual(f.appels, ['waze://?q=Paris'], 'l’appli d’abord')
  t.mock.timers.tick(1400)
  assert.equal(await p, false)
  assert.deepEqual(f.appels.slice(1), ['https://apps.apple.com/app/id323229106'])
  assert.equal(f.ecoutes.size, 0)
})

test('Waze installé : rien d’autre ne s’ouvre, même si on revient vite', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const f = iphone({ devant: 600 })
  const p = ouvrirOuTelecharger('waze://?q=Paris', 'store', f)
  t.mock.timers.tick(700)
  f.cacher(false)
  t.mock.timers.tick(700)
  assert.equal(await p, true)
  assert.deepEqual(f.appels, ['waze://?q=Paris'])
})

test('l’horloge arrêtée pendant le trajet : au retour, pas d’App Store', async () => {
  const vrai = Date.now
  let sonne
  const f = { ...iphone(), setTimeout: (g) => (sonne = g) }
  const p = ouvrirOuTelecharger('waze://', 'store', f)
  Date.now = () => vrai() + 20 * 60000
  try { sonne() } finally { Date.now = vrai }
  assert.equal(await p, true)
})

test('les liens : le point exact quand on l’a, sinon l’adresse ; Plans est toujours là', () => {
  const ecole = { lat: 48.6, lon: 2.48 }
  assert.equal(appli('waze').native.url('École', ecole), 'waze://?ll=48.6,2.48&navigate=yes')
  assert.equal(appli('waze').native.url('3 rue de l’Été, Évry'), `waze://?q=${encodeURIComponent('3 rue de l’Été, Évry')}&navigate=yes`)
  assert.equal(appli('google').native.url('École', ecole), 'comgooglemaps://?daddr=48.6,2.48')
  assert.equal(appli('citymapper').native.url('École', ecole), `citymapper://directions?endcoord=48.6,2.48&endname=${encodeURIComponent('École')}`)
  assert.equal(appli('waze').url('Paris'), 'https://waze.com/ul?q=Paris&navigate=yes', 'sur un ordinateur : le site')
  assert.equal(appli('plans').native, undefined)
})
