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
  assert.deepEqual(photoDuChemin('defi'), { k: 'defi' })
  assert.deepEqual(photoDuChemin('photo'), { k: 'envoyer', pour: null })
  assert.deepEqual(photoDuChemin('photo/mamie'), { k: 'envoyer', pour: 'mamie' })
  assert.deepEqual(photoDuChemin('attentions/d1'), { k: 'voir', id: 'd1' })
  for (const c of ['attentions', 'maison', 'agenda/1', '']) assert.equal(photoDuChemin(c), null)
  assert.equal(publicationDuChemin('fil/p1'), 'p1')
  assert.equal(publicationDuChemin('fil'), null)
})
