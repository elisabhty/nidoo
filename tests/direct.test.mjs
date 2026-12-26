import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { suivable, avecQui, meConcerne, prochainASuivre, cleFois, aPrevoir, annonceDuCompte, proposer } = await loadTs('src/lib/directRegles.ts')

const maintenant = new Date(2026, 10, 27, 12, 0)
const dans = (min) => new Date(maintenant.getTime() + min * 60000).toISOString()
const evt = (id, min, plus = {}) => ({ id, family_id: 'f', title: id, kind: 'rdv', starts_at: dans(min), all_day: false, yearly: false, created_by: 'moi', ...plus })

test('activité en direct : seulement un rendez-vous avec une heure, dans les 8 heures', () => {
  assert.ok(suivable(evt('a', 42), maintenant))
  assert.equal(suivable(evt('a', 42), maintenant).getTime(), new Date(dans(42)).getTime())
  assert.equal(suivable(evt('a', 9 * 60), maintenant), null) // trop loin : iOS ne la garderait pas
  assert.equal(suivable(evt('a', -5), maintenant), null) // déjà commencé
  assert.equal(suivable(evt('a', 0.5), maintenant), null) // dans 30 secondes : trop tard
  assert.equal(suivable(evt('a', 60, { all_day: true }), maintenant), null) // toute la journée : pas d'heure
})

test('avec qui, et qui est concerné', () => {
  const membres = [{ id: 'moi', display_name: 'Ely' }, { id: 'lea', display_name: 'Léa' }, { id: 'papa', display_name: 'Papa' }, { id: 'noe', display_name: 'Noé' }]
  assert.equal(avecQui({ members: [] }, membres, 'moi'), 'Toute la maison')
  assert.equal(avecQui({ members: ['moi', 'lea'] }, membres, 'moi'), 'Avec Léa')
  assert.equal(avecQui({ members: ['lea', 'papa', 'noe'] }, membres, 'moi'), 'Avec Léa, Papa et Noé')
  assert.equal(avecQui({ members: ['moi'] }, membres, 'moi'), null)
  assert.ok(meConcerne({ members: [] }, 'moi') && meConcerne({ members: ['moi'] }, 'moi') && !meConcerne({ members: ['lea'] }, 'moi'))
})

test('lancée toute seule : le plus proche, dans les 2 heures, qui me concerne, une seule fois', () => {
  const events = [evt('loin', 5 * 60), evt('bientot', 90), evt('plusTot', 30, { members: ['lea'] }), evt('anniv', 20, { kind: 'anniversaire' }), evt('ensuite', 100)]
  const p = prochainASuivre(events, 'moi', [], maintenant)
  assert.equal(p.e.id, 'bientot') // « plusTot » ne me concerne pas, l'anniversaire n'a pas de compte à rebours
  // déjà lancée (ou retirée) pour cette fois-là : on passe à la suivante
  assert.equal(prochainASuivre(events, 'moi', [cleFois('bientot', p.at)], maintenant).e.id, 'ensuite')
  assert.equal(prochainASuivre([evt('loin', 5 * 60)], 'moi', [], maintenant), null)
})

// ───── iOS 26 : l'iPhone les lance lui-même, deux heures avant (26 déc. : un événement n'a plus de notification)
const H = (j, h, m = 0) => new Date(2026, 10, j, h, m)
const le = (id, d, plus = {}) => ({ id, family_id: 'f', title: id, kind: 'rdv', starts_at: d.toISOString(), all_day: false, yearly: false, created_by: 'moi', ...plus })
const vue = (l) => l.map((x) => [x.e.id, x.at.getDate(), x.montrer.getHours() * 60 + x.montrer.getMinutes()])

test('prévus d’avance : mes rendez-vous à heure fixe, deux heures avant, trois au plus', () => {
  const events = [le('dentiste', H(28, 14)), le('a lui', H(28, 9), { members: ['lui'] }), le('zoo', H(28, 10), { all_day: true }), le('anniv', H(28, 10), { kind: 'anniversaire' }), le('dans 1 h', H(27, 13)), le('passe', H(27, 9)), le('judo', H(29, 17)), le('piano', H(30, 17)), le('loin', H(30, 19, 30))]
  const la = cleFois('dans 1 h', H(27, 13)) // déjà à l'écran : l'appli vient de le lancer
  assert.deepEqual(vue(aPrevoir(events, 'moi', [la], maintenant)), [['dentiste', 28, 720], ['judo', 29, 900], ['piano', 30, 900]])
  // retiré par moi pour cette fois-là : il n'est pas prévu
  assert.deepEqual(vue(aPrevoir(events, 'moi', [la, cleFois('dentiste', H(28, 14))], maintenant))[0], ['judo', 29, 900])
})
test('prévus d’avance : un événement qui revient compte pour chacune de ses prochaines fois', () => {
  const judo = le('judo', H(4, 17), { weekly: true, repete: 'semaine' }) // le mercredi ; on est vendredi 27
  assert.deepEqual(aPrevoir([judo], 'moi', [], maintenant).map((x) => [x.at.getMonth() + 1, x.at.getDate()]), [[12, 2], [12, 9]])
  const tous = le('ecole', H(2, 8), { repete: 'jour' }) // celui d'aujourd'hui est passé
  assert.deepEqual(vue(aPrevoir([tous], 'moi', [], maintenant)), [['ecole', 28, 360], ['ecole', 29, 360], ['ecole', 30, 360]])
})
test('un seul compte à rebours à la fois, mais personne n’est prévenu moins d’une demi-heure avant', () => {
  assert.deepEqual(vue(aPrevoir([le('a', H(28, 14)), le('b', H(28, 15))], 'moi', [], maintenant)), [['a', 28, 720], ['b', 28, 840]])
  assert.deepEqual(vue(aPrevoir([le('a', H(28, 14)), le('b', H(28, 14, 15))], 'moi', [], maintenant)), [['a', 28, 720], ['b', 28, 735]])
})
test('un autre est déjà à l’écran : celui d’après n’est pas oublié', () => {
  const events = [le('a', H(27, 13)), le('b', H(27, 13, 15)), le('c', H(27, 13, 45))], la = [cleFois('a', H(27, 13))]
  assert.deepEqual(vue(aPrevoir(events, 'moi', la, maintenant)), [['b', 27, 721], ['c', 27, 795]])
  // il commence dans une minute : trop tard
  assert.deepEqual(aPrevoir([le('d', H(27, 12, 1))], 'moi', [], maintenant), [])
})
test('ce que lit la montre quand il apparaît', () => {
  const net = (t) => t.replace(/\u00a0/g, ' ')
  assert.equal(net(annonceDuCompte(H(28, 14), H(28, 12), 'Cabinet')), 'Dans 2 h, à 14 h · Cabinet')
  assert.equal(net(annonceDuCompte(H(28, 14, 30), H(28, 13))), 'Dans 1 h 30, à 14 h 30')
  assert.equal(net(annonceDuCompte(H(28, 14, 5), H(28, 13, 30))), 'Dans 35 min, à 14 h 05')
})

test('le bouton de la carte : le billet devant tout, un autre fichier après la visio et l’itinéraire', () => {
  assert.deepEqual(proposer('billet', true, true), { apres: 'billet', piece: 'billet' })
  assert.deepEqual(proposer('pdf', false, true), { apres: 'route', piece: 'pdf' }) // « Y aller », puis « PDF » une fois arrivé
  assert.deepEqual(proposer('image', true, true), { apres: 'visio', piece: 'image' })
  assert.deepEqual(proposer('fichiers', false, false), { apres: 'billet', piece: 'fichiers' }) // (les iPhone d'avant ne connaissent que « billet »)
  assert.deepEqual(proposer(null, false, true), { apres: 'route' })
  assert.deepEqual(proposer(null, false, false), {})
})
