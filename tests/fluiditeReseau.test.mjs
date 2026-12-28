import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

test('un échec tardif ne remet pas la maison hors ligne après une lecture réussie', async () => {
  const { suivreSynchro, lireSynchro } = await loadTs('src/lib/synchro.ts', { sansReact: true })
  let echouer
  const ancienne = suivreSynchro(() => new Promise((_, ko) => { echouer = ko }), () => false)
  await suivreSynchro(async () => {}, () => false)
  echouer(new Error('ancienne lecture'))
  await assert.rejects(ancienne, /ancienne lecture/)
  assert.deepEqual(lireSynchro(), { fraiche: true, echec: false, lente: false })
})

test('mise à jour web : un geste ou un passage en arrière-plan interrompt le rechargement', async () => {
  const { surveillerMiseAJour } = await loadTs('src/lib/miseAJour.ts')
  const noms = ['location', 'sessionStorage', 'window', 'document', 'requestAnimationFrame', 'fetch']
  const avant = noms.map((nom) => Object.getOwnPropertyDescriptor(globalThis, nom))
  try {
    for (const cas of ['saisie', 'masque', 'geste', 'libre']) {
      const file = [], ecritures = [], visites = []
      const fenetre = new EventTarget()
      fenetre.setTimeout = (f) => file.push(f)
      let repondre
      const reponse = new Promise((ok) => { repondre = ok })
      const page = {
        scripts: [{ src: 'index-avant.js' }], visibilityState: 'visible', activeElement: null,
        documentElement: { dataset: {} }, body: { appendChild() {} },
        createElement: () => ({ style: {}, remove() {} }),
      }
      Object.assign(globalThis, {
        document: page, window: fenetre,
        location: { protocol: 'https:', hostname: 'example.test', href: 'https://example.test/', replace: (url) => visites.push(url) },
        sessionStorage: { getItem: () => null, setItem: (k, v) => ecritures.push([k, v]) },
        requestAnimationFrame: (f) => f(), fetch: () => reponse,
      })
      surveillerMiseAJour()
      const verification = file.shift()()
      if (cas === 'saisie') page.activeElement = { matches: () => true }
      if (cas === 'masque') page.visibilityState = 'hidden'
      repondre({ ok: true, text: async () => 'index-apres.js' })
      await verification
      if (cas === 'geste') fenetre.dispatchEvent(new Event('pointerdown'))
      for (const faire of file) faire()
      assert.equal(visites.length, cas === 'libre' ? 1 : 0, cas)
      assert.equal(ecritures.length, visites.length, cas)
    }
  } finally {
    noms.forEach((nom, i) => {
      if (avant[i]) Object.defineProperty(globalThis, nom, avant[i])
      else delete globalThis[nom]
    })
  }
})
