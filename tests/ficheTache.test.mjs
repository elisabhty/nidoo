// La fiche « Modifier la tâche » (Elisa, 22 déc. : « ça fait trop violet ici ») : la réponse écrite au bout de « Qui peut
// voir ? », et, dans toutes les fiches, le violet plein gardé pour le bouton.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { loadTs } from './loadTs.mjs'

const { accesResume } = await loadTs('src/lib/accesTaches.ts')
const { couleurPuce } = await loadTs('src/lib/puces.ts')

const members = [
  { id: 'moi', display_name: 'Ely' }, { id: 'lea', display_name: 'Léa' }, { id: 'papa', display_name: 'Papa' }, { id: 'jo', display_name: 'Mamie Jo' },
]
const dit = (visibilite, visible_par = [], pour = []) => accesResume({ visibilite, visible_par }, members, 'moi', pour)

test('qui peut voir la tâche, en quelques mots', () => {
  assert.equal(dit('famille'), 'Toute la maison')
  assert.equal(dit('prive'), 'Moi uniquement')
  assert.equal(dit('selection', ['lea']), 'Moi et Léa')
  assert.equal(dit('selection', ['lea', 'papa']), 'Moi, Léa et Papa')
  assert.equal(dit('selection', ['lea', 'papa', 'jo']), 'Moi et 3 proches')
})

test('ceux à qui elle est confiée la voient toujours : ils comptent', () => {
  assert.equal(dit('prive', [], ['papa']), 'Moi et Papa')
  assert.equal(dit('selection', ['lea'], ['papa', 'lea', 'moi']), 'Moi, Léa et Papa')
})

test('personne de choisi, ou un proche parti : elle reste à moi ; un choix gardé d’avant ne compte pas en privé', () => {
  assert.equal(dit('selection'), 'Moi uniquement')
  assert.equal(dit('selection', ['parti']), 'Moi uniquement')
  assert.equal(dit('prive', ['lea']), 'Moi uniquement')
})

test('une puce choisie est pâle et cerclée, jamais en violet plein ; sur le fond de la feuille, les autres sont blanches', () => {
  for (const surFond of [false, true]) {
    assert.ok(!/\bbg-teinte(?!-)/.test(couleurPuce(true, surFond)))
    assert.match(couleurPuce(true, surFond), /inset_0_0_0_1\.5px/)
  }
  assert.match(couleurPuce(false), /^bg-doux /)
  assert.match(couleurPuce(false, true), /^bg-carte /)
})

// La règle (Elisa, 1ᵉʳ et 22 déc.) : dans une fiche, le violet plein reste au bouton qui valide. Ce qui reste plein
// exprès : les onglets, les filtres au-dessus d'une liste, les outils d'un éditeur, le jour d'un calendrier.
test('dans les fiches, aucun choix en violet plein', async () => {
  const fiches = ['components/ficheTache', 'components/choixQui', 'components/choixAcces', 'components/choixEcheance', 'components/categoriesTaches', 'components/enRoute', 'components/maPosition', 'components/importerRecette', 'components/importerLien', 'components/accesAlbum', 'components/endroits', 'screens/Installation']
  for (const f of fiches) {
    const code = await readFile(new URL(`../src/${f}.tsx`, import.meta.url), 'utf8')
    const pleins = code.split('\n').filter((l) => /\? '[^']*\bbg-teinte text-white/.test(l) && /rounded-full/.test(l) && !/\b(h-6 w-6|h-\[26px\])/.test(l) && !/folder\.reserve/.test(l))
    assert.deepEqual(pleins, [], f)
  }
})
