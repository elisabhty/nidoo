import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { heureDuRappel, idRappel, libelleRappel, rappelsAPoser } = await loadTs('src/lib/rappelsRegles.ts')

test('l’heure du rappel : 1 h avant, le matin à 9 h, la veille à 19 h', () => {
  const fois = new Date(2026, 11, 12, 18, 30)
  assert.deepEqual(heureDuRappel(fois, false, 'avant'), new Date(2026, 11, 12, 17, 30))
  assert.deepEqual(heureDuRappel(fois, true, 'avant'), new Date(2026, 11, 12, 9, 0))
  assert.deepEqual(heureDuRappel(fois, false, 'veille'), new Date(2026, 11, 11, 19, 0))
  assert.equal(libelleRappel('avant', true), 'Le matin à 9 h')
  assert.equal(libelleRappel('avant', false), '1 h avant')
  assert.equal(libelleRappel(null, false), 'Aucun')
})

test('un numéro de notification stable par événement', () => {
  assert.equal(idRappel('abc'), idRappel('abc'))
  assert.notEqual(idRappel('abc'), idRappel('abd'))
  assert.ok(idRappel('x') >= 8_000_000 && idRappel('x') < 8_900_000)
})

test('on pose la prochaine fois, jamais un rappel déjà passé, ni celui d’un événement disparu', () => {
  const maintenant = new Date(2026, 11, 3, 10, 0)
  const ev = (id, starts, extra = {}) => ({ id, family_id: 'f', title: id, kind: 'rdv', starts_at: starts.toISOString(), all_day: false, yearly: false, created_by: 'm', ...extra })
  const events = [
    ev('dentiste', new Date(2026, 11, 5, 14, 0), { lieu: 'Cabinet' }),
    ev('passe', new Date(2026, 11, 3, 10, 30)),
    ev('judo', new Date(2026, 10, 26, 17, 0), { weekly: true, repete: 'semaine' }),
  ]
  const r = rappelsAPoser(events, { dentiste: 'veille', passe: 'avant', judo: 'avant', parti: 'avant' }, maintenant)
  assert.deepEqual(r.map((x) => x.eventId), ['dentiste', 'judo'])
  assert.deepEqual(r[0].at, new Date(2026, 11, 4, 19, 0))
  assert.equal(r[0].texte, 'Demain à 14 h · Cabinet')
  assert.deepEqual(r[1].at, new Date(2026, 11, 3, 16, 0))
})

const { resumeRappels, trierRappels, commeListe, idRappelAncien } = await loadTs('src/lib/rappelsRegles.ts')

test('plusieurs rappels : la veille et 1 h avant, chacun son numéro', () => {
  const maintenant = new Date(2026, 11, 3, 10, 0)
  const e = { id: 'dentiste', family_id: 'f', title: 'Dentiste', kind: 'rdv', starts_at: new Date(2026, 11, 5, 14, 0).toISOString(), all_day: false, yearly: false, created_by: 'm', lieu: 'Cabinet\n3 rue Pasteur' }
  const r = rappelsAPoser([e], { dentiste: ['avant', 'veille', '10min'] }, maintenant)
  assert.deepEqual(r.map((x) => x.at), [new Date(2026, 11, 4, 19, 0), new Date(2026, 11, 5, 13, 0), new Date(2026, 11, 5, 13, 50)])
  assert.deepEqual(r.map((x) => x.texte), ['Demain à 14 h · Cabinet', 'Dans 1 h · Cabinet', 'Dans 10 min · Cabinet'])
  assert.equal(new Set(r.map((x) => x.id)).size, 3)
  assert.ok(r.every((x) => x.id >= 8_000_000 && x.id < 8_900_000))
  assert.notEqual(idRappelAncien('dentiste'), undefined)
})

test('ce qui se lit sur la ligne « Rappel »', () => {
  assert.equal(resumeRappels([], false), '')
  assert.equal(resumeRappels(['veille'], false), 'La veille à 19 h')
  assert.equal(resumeRappels(['avant', 'veille'], false), 'La veille, 1 h')
  assert.equal(resumeRappels(['semaine', 'matin'], true), '1 semaine, Le matin')
  assert.deepEqual(trierRappels(['10min', 'veille', 'veille']), ['veille', '10min'])
  assert.deepEqual(commeListe('avant'), ['avant'])
  assert.deepEqual(commeListe(null), [])
})
