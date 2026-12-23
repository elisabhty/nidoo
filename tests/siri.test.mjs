import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { aAjouter } = await loadTs('src/lib/ditASiri.ts')
const { rayonDe, iconeDe } = await loadTs('src/lib/courses.ts')
const dit = (id, titre, genre = 'course', famille = 'f') => ({ id, titre, genre, famille })
const ligne = (title, kind = 'course', done = false) => ({ title, kind, done })

test('ce que Siri a gardé s’écrit comme si on l’avait tapé, une seule fois', () => {
  assert.deepEqual(aAjouter([dit('1', 'Mangue'), dit('2', 'Pommes · 2 kg'), dit('3', 'mangues')], 'f', []), {
    ecrire: [{ ids: ['1', '3'], genre: 'course', titre: 'Mangue' }, { ids: ['2'], genre: 'course', titre: 'Pommes · 2 kg' }],
    regles: [],
  })
})

test('déjà dans la liste : réglé, rien à écrire ; déjà acheté : on le remet', () => {
  assert.deepEqual(aAjouter([dit('1', 'Mangue'), dit('2', 'Lait')], 'f', [ligne('Mangues · 3'), ligne('Lait', 'course', true)]), {
    ecrire: [{ ids: ['2'], genre: 'course', titre: 'Lait' }],
    regles: ['1'],
  })
})

test('une tâche garde ses mots, une autre maison attend la sienne, un blanc s’oublie', () => {
  assert.deepEqual(aAjouter([dit('1', 'Appeler Papi et Mamie', 'tache'), dit('2', 'Mangue', 'course', 'g'), dit('3', '  ')], 'f', [ligne('Mangue')]), {
    ecrire: [{ ids: ['1'], genre: 'tache', titre: 'Appeler Papi et Mamie' }],
    regles: ['3'],
  })
})

test('les articles que Siri connaît d’avance : uniques, moins de 1 000 phrases, chacun son rayon et son icône', () => {
  const swift = readFileSync('ios/App/App/SiriRaccourcis.swift', 'utf8')
  const tous = swift.match(/static let tous: \[String\] = """\n([\s\S]*?)"""/)[1].replaceAll('\\\n', '').split(',').map((x) => x.trim())
  assert.equal(new Set(tous).size, tous.length)
  const tournures = (swift.match(/\\\(\\\.\$article\) [^"]*\\\(\.applicationName\)"/g) ?? []).length
  assert.equal(tournures, 4)
  assert.ok(tous.length * tournures + 10 < 1000, `${tous.length * tournures} phrases`)
  for (const t of tous) {
    const nom = t.replace(/^(?:des|du|de la|une?|de l’) ?/, '')
    assert.notEqual(rayonDe(nom).key, 'autres', nom)
    assert.ok(iconeDe(nom), nom)
  }
  // toutes les phrases disent le nom de l'appli (Apple l'exige)
  for (const p of swift.match(/phrases: \[[\s\S]*?\]/g)) for (const l of p.split('\n').filter((x) => x.includes('"'))) assert.ok(l.includes('\\(.applicationName)'), l)
})
