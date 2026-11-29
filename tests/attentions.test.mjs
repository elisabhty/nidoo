import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { attentionsEnAttente } = await loadTs('src/lib/attentions.ts')

test('les attentions alternent gestes et dessins dans l’ordre, en ignorant les gestes déjà lus ou pour un autre proche', () => {
  const geste = (id, heure, to_member = 'moi', seen_at = null) => ({
    id,
    to_member,
    seen_at,
    created_at: `2026-11-18T${heure}:00:00Z`,
  })
  const dessins = [{ id: 'dessin', created_at: '2026-11-18T09:00:00Z' }]
  const gestes = [geste('calin', '11'), geste('lu', '06', 'moi', '2026-11-18T07:00:00Z'), geste('pour-lea', '07', 'lea'), geste('mot', '08')]
  assert.deepEqual(attentionsEnAttente(gestes, dessins, 'moi').map(({ kind, item }) => [kind, item.id]), [
    ['geste', 'mot'],
    ['dessin', 'dessin'],
    ['geste', 'calin'],
  ])
})

test('le dessin touché dans le bandeau passe d’abord, puis on retrouve l’ordre des autres attentions', () => {
  const gestes = [{ id: 'mot', to_member: 'moi', seen_at: null, created_at: '2026-11-18T08:00:00Z' }]
  const dessins = [
    { id: 'hier', created_at: '2026-11-18T07:00:00Z' },
    { id: 'annoncé', created_at: '2026-11-18T09:00:00Z' },
  ]
  assert.deepEqual(attentionsEnAttente(gestes, dessins, 'moi', 'annoncé').map(({ item }) => item.id), ['annoncé', 'hier', 'mot'])
  assert.deepEqual(attentionsEnAttente(gestes, dessins.slice(0, 1), 'moi', 'annoncé').map(({ item }) => item.id), ['hier', 'mot'])
})
