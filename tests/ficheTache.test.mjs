// La fiche « Modifier la tâche » (Elisa, 22 déc. : « ça fait trop violet ici ») : la réponse écrite au bout de « Qui peut
// voir ? », et le violet plein gardé pour le bouton.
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

test('une puce douce n’est jamais pleine ; sans « doux », rien ne change ailleurs', () => {
  assert.ok(!/\bbg-teinte(?!-)/.test(couleurPuce(true, { doux: true })))
  assert.equal(couleurPuce(true, { grand: true }), 'bg-teinte text-white')
  assert.equal(couleurPuce(false, { grand: true }), 'bg-carte text-encre')
  assert.equal(couleurPuce(false), 'bg-fond text-encre')
})

test('dans la fiche, toutes les puces sont douces', async () => {
  const fiche = await readFile(new URL('../src/components/ficheTache.tsx', import.meta.url), 'utf8')
  for (const c of ['ChoixQui', 'ChoixAcces', 'ChoixCategorie', 'ChoixEcheance']) assert.match(fiche, new RegExp(`<${c} grand doux`), c)
  assert.ok(!/bg-teinte text-white/.test(fiche))
})
