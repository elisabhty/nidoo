import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { enRetard, ordonnerTaches, regrouperTaches } from '../src/lib/ordreTaches.ts'

const AJD = '2026-12-29'
const t = (id, echeance, created_at, plus = {}) => ({ id, echeance, created_at, ...plus })
const ids = (l, quand = () => 0) => ordonnerTaches(l, quand, AJD).map((x) => x.id)

test('en retard en premier, puis par date, puis les dernières ajoutées', () => {
  const l = [t('demain2', '2026-12-30', '2026-12-28T10'), t('libre-vieille', null, '2026-12-01'), t('demain1', '2026-12-30', '2026-12-28T09'), t('libre-neuve', null, '2026-12-29'), t('retard', '2026-12-28', '2026-12-20'), t('tres-retard', '2026-12-10', '2026-12-25'), t('ajd', '2026-12-29', '2026-12-02')]
  assert.deepEqual(ids(l), ['tres-retard', 'retard', 'ajd', 'demain2', 'demain1', 'libre-neuve', 'libre-vieille'])
})

test('le même jour : celle qui a une heure avant, de la plus tôt à la plus tard', () => {
  assert.deepEqual(ids([t('a', AJD, '3'), t('b', AJD, '1', { heure: '18:00' }), t('c', AJD, '2', { heure: '09:00' })]), ['c', 'b', 'a'])
})

test('une tâche d’événement en retard monte devant tout ; les autres restent avec leur événement', () => {
  const quand = (x) => ({ noel: 200, fete: 100 })[x.event_id] ?? 0
  const l = [t('noel1', null, '5', { event_id: 'noel' }), t('fete1', '2026-12-31', '4', { event_id: 'fete' }), t('noel2', '2026-12-28', '3', { event_id: 'noel' }), t('libre', null, '2'), t('fete2', '2026-12-30', '1', { event_id: 'fete' })]
  assert.deepEqual(ids(l, quand), ['noel2', 'libre', 'fete2', 'fete1', 'noel1'])
})

test('aujourd’hui n’est pas en retard, sans date non plus', () => {
  assert.equal(enRetard({ echeance: AJD }, AJD), false)
  assert.equal(enRetard({ echeance: null }, AJD), false)
  assert.equal(enRetard({ echeance: '2026-12-28' }, AJD), true)
})

test('une tâche ajoutée à l’instant arrive juste après le retard, sans passer devant lui', () => {
  const l = [t('retard', '2026-12-20', '1'), t('ajd', AJD, '2'), t('neuve1', null, '8'), t('neuve2', '2027-02-01', '9'), t('neuve-retard', '2026-12-27', '7')]
  assert.deepEqual(ordonnerTaches(l, () => 0, AJD, (x) => x.id.startsWith('neuve')).map((x) => x.id), ['retard', 'neuve-retard', 'neuve2', 'neuve1', 'ajd'])
})

test('un retard reste dans la carte de son événement, même après Voir plus', () => {
  const evt = (id) => ['a', 'b'].includes(id) ? { id } : undefined
  const liste = [
    t('retard', '2026-12-21', '1', { event_id: 'a' }),
    t('maison', null, '2'),
    t('autre', null, '3', { event_id: 'b' }),
    t('suite', null, '4', { event_id: 'a' }),
    t('inaccessible', null, '5', { event_id: 'prive' }),
  ]
  const debut = regrouperTaches(liste.slice(0, 2), evt)
  assert.deepEqual(debut.libres, [liste[1]])
  assert.deepEqual(debut.groupes[0].taches, [liste[0]])
  const { libres, groupes } = regrouperTaches(liste, evt)
  assert.deepEqual(libres, [liste[1], liste[4]])
  assert.deepEqual(groupes.map(g => g.taches.map(x => x.id)), [['retard', 'suite'], ['autre']])
})


test('la vue En cours affiche son nombre, sur les tâches restant à faire (pas seulement la page visible)', () => {
  const code = readFileSync(new URL('../src/screens/Organize.tsx', import.meta.url), 'utf8')
  assert.match(code, /key: 'toutes', label: <>En cours[^\n]*<Nombre n=\{todo\.length\} \/>/)
  assert.match(code, /todo = todo\.filter\(\(i\) => !retraitDe\(i\)\)/)
})


test('les préparatifs non datés d’un événement terminé sont en retard, sans modifier la tâche', () => {
  const fin = '2026-12-20'
  const sansDate = t('préparatif', null, '2026-12-01', { event_id: 'fete' })
  assert.equal(enRetard(sansDate, AJD, fin), true)
  assert.equal(enRetard(sansDate, AJD, AJD), false)
  assert.equal(enRetard(sansDate, AJD, '2027-01-02'), false)
  assert.equal(enRetard(sansDate, AJD, null), false)
  assert.equal(enRetard({ echeance: '2027-01-02' }, AJD, fin), false)
  assert.equal(enRetard({ echeance: fin }, AJD, '2027-01-02'), true)
  const l = [t('libre', null, '7'), t('retard', '2026-12-24', '9'), sansDate, t('futur', null, '5', { event_id: 'autre' })]
  const dateEvt = x => x.event_id === 'fete' ? fin : x.event_id === 'autre' ? '2027-01-02' : null
  assert.deepEqual(ordonnerTaches(l, x => x.event_id ? 100 : 0, AJD, () => false, dateEvt).map(x => x.id), ['préparatif', 'retard', 'libre', 'futur'])
  assert.equal(sansDate.echeance, null)
})

test('la carte utilise la fin de l’événement pour le retard et affiche le mois', () => {
  const code = readFileSync(new URL('../src/screens/Organize.tsx', import.meta.url), 'utf8')
  assert.match(code, /isoJour\(finDe\(e, nextOccurrence\(e, false, maintenantTaches\)\)\)/)
  assert.match(code, /enRetard\(t, aujourdhui, finEvt\(t\)\)/)
  assert.match(code, /retards > 0 && .*month: 'short'/)
  assert.match(code, /retards > 0 \? 'text-peche-fonce'/)
})
