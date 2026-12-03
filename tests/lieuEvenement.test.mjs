import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { composerLieu, lireLieu, lieuUneLigne, lieuCourt } = await loadTs('src/lib/lieuEvenement.ts')
const { lieuAffiche, lieuComplet, lieuPourItineraire, renommerLieu, nomDuLieu } = await loadTs('src/lib/endroits.ts')
const ecole = { id: 'e1', family_id: 'f', nom: 'École', adresse: '3 rue des Écoles, Annecy', lat: 45.9, lon: 6.1, rayon_m: 150, created_at: '' }

test('un lieu en trois parties, et les anciens tels quels', () => {
  assert.equal(composerLieu({ nom: 'Chez Mamie', adresse: '3 rue des Lilas, Annecy', complement: 'Bât. B, 2e étage' }), 'Chez Mamie\n3 rue des Lilas, Annecy\nBât. B, 2e étage')
  assert.equal(composerLieu({ nom: '', adresse: '3 rue des Lilas', complement: '' }), '3 rue des Lilas')
  assert.equal(composerLieu({ nom: 'Chez Mamie', adresse: '', complement: '' }), 'Chez Mamie')
  assert.equal(composerLieu({ nom: ' ', adresse: '', complement: '' }), null)
  assert.equal(composerLieu({ nom: 'Chez Mamie', adresse: '3 rue des Lilas', complement: '' }), 'Chez Mamie\n3 rue des Lilas')
  assert.deepEqual(lireLieu('Chez Mamie\n3 rue des Lilas\nBât. B'), { nom: 'Chez Mamie', adresse: '3 rue des Lilas', complement: 'Bât. B' })
  assert.deepEqual(lireLieu('Chez Papa, 3 rue des Lilas, Annecy'), { nom: '', adresse: 'Chez Papa, 3 rue des Lilas, Annecy', complement: '' })
  assert.equal(lieuUneLigne('Chez Mamie\n3 rue des Lilas\nBât. B'), 'Chez Mamie, 3 rue des Lilas, Bât. B')
  assert.equal(lieuCourt('Chez Mamie\n3 rue des Lilas\nBât. B'), 'Chez Mamie')
  assert.equal(lieuCourt('3 rue des Lilas, Annecy'), '3 rue des Lilas')
})

test('ce qu’on affiche, et l’itinéraire seulement quand on sait où c’est', () => {
  assert.deepEqual(lieuAffiche('Chez Mamie\n3 rue des Lilas\nBât. B', []), { titre: 'Chez Mamie', detail: '3 rue des Lilas · Bât. B', endroit: null, itineraire: true })
  assert.equal(lieuAffiche('Chez Mamie\n\nBât. B', []).itineraire, false)
  assert.equal(lieuAffiche('École', [ecole]).detail, '3 rue des Écoles, Annecy')
  const avecComplement = lieuAffiche('École\n\nEntrée rue Pasteur', [ecole])
  assert.equal(avecComplement.detail, '3 rue des Écoles, Annecy · Entrée rue Pasteur')
  assert.equal(avecComplement.itineraire, true)
  assert.equal(lieuComplet('École\n\nEntrée rue Pasteur', [ecole]), 'École, 3 rue des Écoles, Annecy, Entrée rue Pasteur')
  assert.equal(lieuPourItineraire('Chez Mamie\n3 rue des Lilas\nBât. B', []), '3 rue des Lilas')
  assert.equal(nomDuLieu('École\n\nEntrée rue Pasteur'), 'École')
  assert.equal(renommerLieu('École\n\nEntrée rue Pasteur', 'Collège'), 'Collège\n\nEntrée rue Pasteur')
  assert.equal(renommerLieu('École', 'Collège'), 'Collège')
})
