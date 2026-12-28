import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { PHOTO_CHALLENGES } = await loadTs('src/lib/data.ts')
const { photoDuChemin, publicationDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })

test('le défi du jour du widget : la même liste, dans le même ordre, que dans l’appli', () => {
  const swift = readFileSync('ios/App/NidooWidgets/Photos.swift', 'utf8')
  const liste = [...swift.slice(swift.indexOf('static let photos = ['), swift.indexOf('static func duJour')).matchAll(/^\s+"(.+)",$/gm)].map((m) => m[1])
  assert.deepEqual(liste, PHOTO_CHALLENGES)
})

test('ce que le widget ouvre : le défi, l’appareil photo pour quelqu’un, la photo reçue, la publication', () => {
  // « Je relève » : l'appareil photo tout de suite (Elisa, 27 déc.)
  assert.deepEqual(photoDuChemin('defi'), { k: 'defi', relever: true })
  assert.deepEqual(photoDuChemin('photo'), { k: 'envoyer', pour: null })
  assert.deepEqual(photoDuChemin('photo/mamie'), { k: 'envoyer', pour: 'mamie' })
  // « Tous », dans le grand widget : la feuille s'ouvre pour toute la maison
  assert.deepEqual(photoDuChemin('photo/tous'), { k: 'envoyer', pour: 'tous' })
  assert.match(readFileSync('src/screens/Home.tsx', 'utf8'), /d\.pour === 'tous' && others\.length \? \{ k: 'dessin', tous: true, photo: true \}/)
  assert.deepEqual(photoDuChemin('attentions/d1'), { k: 'voir', id: 'd1' })
  for (const c of ['attentions', 'maison', 'agenda/1', '']) assert.equal(photoDuChemin(c), null)
  assert.equal(publicationDuChemin('fil/p1'), 'p1')
  assert.equal(publicationDuChemin('fil'), null)
})

test('un seul widget : une photo du fil y va comme celle du défi, et il dit si c’est un dessin, une carte ou une photo', () => {
  const lire = (f) => readFileSync(f, 'utf8')
  const fil = lire('src/screens/FilFamilial.tsx'), sql = lire('supabase/migrations/20261225050000_widgets_photos_gestes.sql'), vue = lire('ios/App/NidooWidgets/VuesPhotos.swift')
  assert.match(fil, /photo && !vignetteActive && surWidget \? \{ widget: true \}/)
  assert.match(sql, /'s', x\.sorte/)
  for (const s of ['dessin', 'carte']) {
    assert.ok(sql.includes(`'${s}'`), s)
    assert.ok(vue.includes(`case "${s}"`), s)
  }
})

test('« Aussi sur les widgets » : oui tant qu’on n’a pas dit non, et le choix est gardé', async () => {
  const garde = new Map()
  globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => garde.set(k, v) }
  const { surWidgets, choisirSurWidgets } = await loadTs('src/lib/surWidgets.ts')
  assert.equal(surWidgets(), true)
  choisirSurWidgets(false)
  assert.equal(surWidgets(), false)
  choisirSurWidgets(true)
  assert.equal(surWidgets(), true)
  delete globalThis.localStorage
})

test('les raccourcis du grand widget gardent la personne choisie ou demandent à qui envoyer', () => {
  for (const format of ['mot', 'attention']) {
    for (const pour of [null, 'tous', 'ely']) {
      assert.deepEqual(photoDuChemin(format + (pour ? '/' + pour : '')), { k: 'envoyer', pour, format })
    }
  }
})
