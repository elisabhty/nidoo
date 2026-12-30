import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { demandeDuChemin, photoDuChemin, cibleAttentionWidget, nuitsDuChemin, publicationDuChemin } =
  await loadTs('src/lib/demandes.ts', { sansReact: true })
const { cheminChez } = await loadTs('src/lib/maisonsWidgets.ts')
const { ouverturesWidgets } = await loadTs('src/lib/suiviWidgets.ts')
const { attentionsEnAttente } = await loadTs('src/lib/attentions.ts')

test('les liens conservent la maison, la date et l’action demandée', () => {
  for (const [chemin, attendu] of [
    ['agenda', { seg: 'agenda', evt: undefined }],
    ['agenda/e/rejoindre', { seg: 'agenda', evt: 'e', faire: 'rejoindre' }],
    ['agenda/e/y-aller', { seg: 'agenda', evt: 'e', faire: 'aller' }],
    ['agenda/e/billet', { seg: 'agenda', evt: 'e', faire: 'billet' }],
    ['afaire', { seg: 'tache' }], ['organiser', { seg: 'tache', tout: true }],
    ['courses', { seg: 'course' }], ['repas/2026-12-30', { seg: 'repas', jour: '2026-12-30' }],
    ['budget/maison/photo', { seg: 'budget', budget: null, noter: 'photo' }],
    ['budget/b/saisir', { seg: 'budget', budget: 'b', noter: 'saisir' }],
  ]) {
    const lien = cheminChez('chez/m2/' + chemin)
    assert.equal(lien.maison, 'm2')
    assert.deepEqual(demandeDuChemin(lien.chemin), attendu, chemin)
  }
  assert.deepEqual(nuitsDuChemin('nuits/b'), { bebe: 'b' })
  assert.equal(publicationDuChemin('fil/p'), 'p')
  assert.deepEqual(photoDuChemin('humeur'), { k: 'humeur' })
  assert.deepEqual(photoDuChemin('attentions/d'), { k: 'voir', id: 'd' })
  assert.deepEqual(photoDuChemin('defi'), { k: 'defi', relever: true })
})

test('chaque appui choisit son format et son proche sans élargir les destinataires', () => {
  const proches = [{ id: 'ely', user_id: 'a' }, { id: 'lou', user_id: 'b' }, { id: 'sans', user_id: null }]
  const vues = []
  const w = ouverturesWidgets(c => vues.push(cibleAttentionWidget(photoDuChemin(c), proches)), async () => ({}))
  for (const c of ['attention/ely', 'mot/ely', 'photo/lou', 'photo/tous', 'attention/sans', 'mot/parti']) w.recevoir(c)
  assert.deepEqual(vues, [
    { to: 'ely', tous: false, mot: false, photo: false },
    { to: 'ely', tous: false, mot: true, photo: false },
    { to: 'lou', tous: false, mot: false, photo: true },
    { to: null, tous: true, mot: false, photo: true },
    { to: null, tous: false, mot: false, photo: false },
    { to: null, tous: false, mot: true, photo: false },
  ])
  assert.equal(cibleAttentionWidget(photoDuChemin('attention'), []), null)
})

test('le geste touché passe avant le premier geste en attente', () => {
  const swift = readFileSync('ios/App/NidooWidgets/VuesPhotos.swift', 'utf8')
  assert.ok(swift.includes('if p.billet && p.recue { return "recus/\\(p.id)" }'))
  const gestes = ['mot', 'calin'].map((id, i) => ({ id, to_member: 'moi', seen_at: null, created_at: '2026-12-30T0' + i + ':00:00Z' }))
  assert.equal(attentionsEnAttente(gestes, [], 'moi', 'calin')[0].item.id, 'calin')
})
