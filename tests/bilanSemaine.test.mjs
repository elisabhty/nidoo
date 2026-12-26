import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const B = await loadTs('src/lib/bilanSemaine.ts')
const G = await loadTs('src/lib/garde.ts')
// le dimanche 27 décembre 2026, au soir
const soir = new Date(2026, 11, 27, 19, 0)

test('s’ouvre le dimanche à partir de 18 h, et regarde la semaine qui finit', () => {
  assert.equal(B.soirDuBilan(soir), true)
  assert.equal(B.soirDuBilan(new Date(2026, 11, 27, 17, 59)), false)
  assert.equal(B.soirDuBilan(new Date(2026, 11, 26, 20)), false)
  assert.equal(B.lundiDuBilan(soir), '2026-12-21')
  // le lundi matin : encore la semaine d'avant
  assert.equal(B.lundiDuBilan(new Date(2026, 11, 28, 8)), '2026-12-21')
  assert.equal(B.lundiDuBilan(new Date(2026, 11, 30, 8)), '2026-12-28')
  assert.equal(B.direSemaine('2026-12-21'), 'Du 21 au 27 décembre')
  assert.equal(B.direSemaine('2026-12-28'), 'Du 28 décembre au 3 janvier')
})

test('les tâches : ce qui presse, puis les miennes, puis les plus anciennes', () => {
  const t = (id, echeance, created_at) => ({ id, echeance, created_at })
  const l = [t('vieille', null, '2026-01'), t('moi', null, '2026-03'), t('demain', '2026-12-28', '2026-05'), t('retard', '2026-12-20', '2026-06')]
  assert.deepEqual(B.rangerTaches(l, (x) => x.id === 'moi').map((x) => x.id), ['retard', 'demain', 'moi', 'vieille'])
})

test('deux maisons : des séjours, et sept nuits par semaine', () => {
  const g = { rythme: G.rythmeDeDepart('2026-12-21', { modele: '2255', cycle: G.cycleDe('2255'), vacances: 'rythme' }), vacances: [], echanges: [] }
  const s = B.sejoursDeLaSemaine(g, '2026-12-21')
  assert.deepEqual(s, [{ c: 'a', du: 0, n: 2 }, { c: 'b', du: 2, n: 2 }, { c: 'a', du: 4, n: 3 }])
  assert.equal(B.nuitsChez(s, 'a') + B.nuitsChez(s, 'b'), 7)
  // une nuit échangée se voit
  const e = B.sejoursDeLaSemaine({ ...g, echanges: [{ pour: 'b', prend: '2026-12-21', rend: null }] }, '2026-12-21')
  assert.deepEqual(e[0], { c: 'b', du: 0, n: 1 })
  // des frères et sœurs aux mêmes nuits : une page ; chacun ses nuits, ou deux papas : deux pages
  const autre = { ...g, rythme: { ...g.rythme, ref: '2026-12-28' } }
  const x = (id, lien) => ({ id, lien, cote: 'a' })
  assert.equal(B.memesNuits([{ x: x('noe', '1'), g }, { x: x('lea', '1'), g }], '2026-12-21').length, 1)
  assert.equal(B.memesNuits([{ x: x('noe', '1'), g }, { x: x('lea', '1'), g: autre }], '2026-12-21').length, 2)
  assert.equal(B.memesNuits([{ x: x('noe', '1'), g }, { x: x('lea', '2'), g }], '2026-12-21').length, 2)
})

const r = { bebe_id: 'lou', family_id: 'f', parents: ['moi', 'papa'], debut: 21 * 60, releve: 2 * 60, fin: 7 * 60, premier: 'moi', ref: '2026-12-27', repas: 'biberon', allaite: null }
const reveil = (j, h) => ({ id: `${j}${h}`, family_id: 'f', bebe_id: 'lou', member_id: 'moi', kind: 'biberon', cote: null, at: new Date(2026, 11, j, h, 10).toISOString() })

test('les nuits : les sept dernières finies ; une nuit sans note n’est pas une nuit sans réveil', () => {
  const l = B.septNuits(r, [], [reveil(20, 23), reveil(24, 22), reveil(25, 3), reveil(27, 1), reveil(27, 4), reveil(27, 6)], soir)
  assert.deepEqual(l.map((x) => x.cle), ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'])
  assert.deepEqual(l.map((x) => x.n), [1, null, null, null, 2, null, 3])
  assert.equal(B.plusCalme(l).cle, '2026-12-20')
  // deux nuits notées : on ne compare pas ; deux à égalité : aucune
  assert.equal(B.plusCalme([{ cle: 'a', n: 1 }, { cle: 'b', n: 2 }, { cle: 'c', n: null }]), null)
  assert.equal(B.plusCalme([{ cle: 'a', n: 1 }, { cle: 'b', n: 1 }, { cle: 'c', n: 3 }]), null)
})

test('qui veille en premier alterne chaque soir', () => {
  assert.deepEqual(B.quiVeille(r, '2026-12-27').map((x) => x.qui), ['moi', 'papa', 'moi', 'papa', 'moi', 'papa', 'moi'])
})

test('la semaine qui vient : jusqu’au dimanche suivant, sans ce qui est passé, avec un séjour déjà commencé', () => {
  const e = (id, d, fin) => ({ id, at: d, fin })
  const l = B.aVenir([e('passe', new Date(2026, 11, 27, 10)), e('dimanche', new Date(2027, 0, 3, 16)), e('apres', new Date(2027, 0, 4, 9)), e('ski', new Date(2026, 11, 26, 9), new Date(2027, 0, 2, 9)), e('demain', new Date(2026, 11, 28, 14))], '2026-12-21', soir)
  assert.deepEqual(l.map((x) => x.id), ['ski', 'demain', 'dimanche'])
})
