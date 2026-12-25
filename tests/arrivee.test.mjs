import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { aLaMaison, attenteDepuis, motAnniversaire, ordreAccueil, placesAccueil, quiAccueille, quiAttend } = await loadTs('src/lib/arrivee.ts')
const net = (s) => s.replace(/\u00a0/g, ' ')

test('Qui attend dans la maison : jamais « 1 personnes », jamais un trou', () => {
  assert.equal(net(quiAttend(3, '', 'Flocon')), '3 proches et Flocon t’attendent !')
  assert.equal(net(quiAttend(1, '', null)), 'Un proche t’attend !')
  assert.equal(net(quiAttend(1, '', 'Moka')), 'Un proche et Moka t’attendent !')
  assert.equal(net(quiAttend(1, 'Marie', null)), 'Marie t’attend !')
  assert.equal(net(quiAttend(1, 'Marie', 'Moka')), 'Marie t’attend, avec Moka !')
  assert.equal(net(quiAttend(2, 'Marie', null)), 'Marie t’attend, avec un autre proche !')
  assert.equal(net(quiAttend(5, 'Marie', 'Moka')), 'Marie t’attend, avec 4 autres proches et Moka !')
})

test('Mochi compte les jours jusqu’à l’anniversaire', () => {
  const le = (j, m, a) => motAnniversaire(j, m, 'mars', new Date(...a))
  assert.match(le(22, 12, [2026, 11, 22, 23, 50]), /aujourd’hui/)
  assert.match(le(23, 12, [2026, 11, 22]), /demain/)
  assert.match(le(1, 1, [2026, 11, 31]), /demain/)
  assert.match(le(5, 1, [2026, 11, 22]), /Plus que 14 jours/)
  assert.match(le(29, 3, [2026, 2, 27]), /Plus que 2 jours/) // le passage à l’heure d’été
  assert.match(le(14, 3, [2026, 11, 22]), /^Le 14 mars \?/)
  assert.match(le(1, 3, [2026, 5, 1]), /^Le 1er mars \?/)
  assert.match(le(29, 2, [2027, 1, 27]), /demain/)
  assert.match(le(29, 2, [2028, 1, 27]), /Plus que 2 jours/)
})

test('À qui la demande est partie, et depuis quand', () => {
  assert.equal(net(aLaMaison('Famille des Tilleuls')), 'à la Famille des Tilleuls')
  assert.equal(net(aLaMaison('Les Martin')), 'à « Les Martin »')
  const la = new Date(2026, 11, 25, 19, 0), depuis = (...a) => net(attenteDepuis(new Date(...a).toISOString(), la))
  assert.equal(depuis(2026, 11, 25, 18, 59, 40), 'En attente depuis un instant')
  assert.equal(depuis(2026, 11, 25, 18, 57), 'En attente depuis 3 min')
  assert.equal(depuis(2026, 11, 25, 9, 0), 'En attente depuis ce matin')
  assert.equal(depuis(2026, 11, 25, 15, 0), 'En attente depuis cet après-midi')
  assert.equal(depuis(2026, 11, 24, 23, 30), 'En attente depuis hier')
  assert.equal(depuis(2026, 11, 22, 23, 30), 'En attente depuis 3 jours')
})

test('Ceux qui sortent m’accueillir : les grands d’abord, jamais moi, et la phrase ne déborde pas', () => {
  const m = (id, user_id, j) => ({ id, user_id, joined_at: new Date(2026, 11, j).toISOString() })
  assert.deepEqual(ordreAccueil([m('moi', 'u0', 25), m('lou', null, 1), m('lea', 'u2', 3), m('papa', 'u1', 2)], 'moi').map((x) => x.id), ['papa', 'lea', 'lou'])
  assert.equal(net(quiAccueille(['Papa'], null)), 'Papa est là pour t’accueillir.')
  assert.equal(net(quiAccueille(['Mamie Jo', 'Papa'], 'Flocon')), 'Mamie Jo, Papa et Flocon sont là pour t’accueillir.')
  assert.equal(net(quiAccueille(['A', 'B', 'C', 'D', 'E', 'F', 'G'], null)), 'A, B, C, D et 3 autres proches sont là pour t’accueillir.')
  assert.equal(quiAccueille([], null), 'Ta maison t’attendait.')
})

test('Devant la maison : moi au milieu, chacun sur l’île, personne au même endroit', () => {
  for (let n = 1; n <= 7; n++) {
    const p = placesAccueil(n)
    assert.equal(p[0].x, 50)
    assert.equal(new Set(p.map((x) => x.x)).size, n)
    for (const { x, y } of p) assert.ok(x > 5 && x < 95 && y >= 1 && y < 13, `${n} : ${x}, ${y}`)
  }
})
