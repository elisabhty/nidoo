import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { momentIci, momentALaPlace, tacheALAccueil, detailTache } = await loadTs('src/lib/accueil.ts')

const tache = (id, o = {}) => ({ id, family_id: 'f', kind: 'tache', title: id, done: false, done_by: null, assigned_to: null, created_by: 'papa', created_at: '2026-12-02T08:00:00Z', ...o })
const membres = [{ id: 'moi', display_name: 'Elisa' }, { id: 'papa', display_name: 'Papa' }]

test('ce qui ne peut pas attendre remonte sous la maison, le reste demeure dans « Pour toi » (Elisa, 2 déc.)', () => {
  // le mode simple aussi : un grand-parent le voit avant la liste des rendez-vous (l'audit du 25 déc.)
  for (const k of ['pense', 'anniv', 'simple']) {
    assert.equal(momentIci(k, 'haut'), true, k)
    assert.equal(momentIci(k, 'bas'), false, k)
  }
  for (const k of ['anniv-demain', 'semaine', 'humeur', 'inviter', 'installer', 'notifs', 'naissance', 'perso', 'widgets']) {
    assert.equal(momentIci(k, 'haut'), false, k)
    assert.equal(momentIci(k, 'bas'), true, k)
  }
  // sans place : toutes les cartes, comme avant
  assert.equal(momentIci('pense'), true)
  assert.equal(momentIci('humeur'), true)
})

test('une seule carte du moment à la fois : en haut si elle ne peut pas attendre, sinon dans « Pour toi »', () => {
  const c = (k) => ({ k })
  // un proche pense à moi : sa carte est en haut, et « Pour toi » attend (la suivante viendra après, comme avant)
  assert.deepEqual(momentALaPlace([c('pense'), c('humeur')], 'haut'), c('pense'))
  assert.equal(momentALaPlace([c('pense'), c('humeur')], 'bas'), null)
  assert.deepEqual(momentALaPlace([c('anniv'), c('semaine')], 'haut'), c('anniv'))
  assert.equal(momentALaPlace([c('anniv'), c('semaine')], 'bas'), null)
  // rien d'urgent : la carte est dans « Pour toi », rien en haut
  assert.equal(momentALaPlace([c('humeur'), c('perso')], 'haut'), null)
  assert.deepEqual(momentALaPlace([null, c('humeur'), c('perso')], 'bas'), c('humeur'))
  // rien du tout
  assert.equal(momentALaPlace([], 'haut'), null)
  assert.equal(momentALaPlace([null], 'bas'), null)
  // sans place : la première, comme avant
  assert.deepEqual(momentALaPlace([c('pense'), c('humeur')]), c('pense'))
})

test('la tâche à cocher depuis l’accueil : la seule de la liste, sinon la première des miennes', () => {
  assert.equal(tacheALAccueil([], 'moi'), null)
  // ni les courses, ni ce qui est déjà fait
  assert.equal(tacheALAccueil([tache('pain', { kind: 'course' }), tache('resto', { done: true })], 'moi'), null)
  // une seule : c'est elle, pour qui qu'elle soit
  assert.deepEqual(tacheALAccueil([tache('resto', { assigned_to: 'papa' }), tache('pain', { kind: 'course' })], 'moi'), { tache: tache('resto', { assigned_to: 'papa' }), autres: 0 })
  // plusieurs : la plus récente des miennes (comme en tête d'Organiser), les autres se comptent
  const liste = [tache('poubelles'), tache('mamie', { assigned_to: 'moi', created_at: '2026-11-20T04:32:00Z' }), tache('cadeau', { assigned_to: 'moi', created_at: '2026-12-02T07:00:00Z' }), tache('resto', { assigned_to: 'papa', created_at: '2026-12-02T09:00:00Z' })]
  assert.equal(tacheALAccueil(liste, 'moi').tache.id, 'cadeau')
  assert.equal(tacheALAccueil(liste, 'moi').autres, 3)
  // la liste n'est pas modifiée
  assert.deepEqual(liste.map((t) => t.id), ['poubelles', 'mamie', 'cadeau', 'resto'])
  // plusieurs, aucune pour moi : l'accueil dit seulement combien il en reste
  assert.equal(tacheALAccueil([tache('poubelles'), tache('resto', { assigned_to: 'papa' })], 'moi'), null)
})

test('sous le titre de la tâche : pour qui, et combien d’autres attendent', () => {
  assert.equal(detailTache(tache('mamie', { assigned_to: 'moi' }), 0, 'moi', membres), 'À faire · Pour toi')
  assert.equal(detailTache(tache('resto', { assigned_to: 'papa' }), 0, 'moi', membres), 'À faire · Pour Papa')
  assert.equal(detailTache(tache('poubelles'), 0, 'moi', membres), 'À faire · La liste de la maison')
  // quelqu'un qui a quitté la famille : la liste de la maison
  assert.equal(detailTache(tache('vieux', { assigned_to: 'parti' }), 0, 'moi', membres), 'À faire · La liste de la maison')
  assert.equal(detailTache(tache('mamie', { assigned_to: 'moi' }), 1, 'moi', membres), 'Pour toi · 1 autre à faire')
  assert.equal(detailTache(tache('mamie', { assigned_to: 'moi' }), 2, 'moi', membres), 'Pour toi · 2 autres à faire')
})
