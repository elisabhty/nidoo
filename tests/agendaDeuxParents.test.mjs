// L'audit du 28 déc. : deux parents qui suivent le même calendrier l'apportaient chacun, et un nom très long pouvait revenir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const A = await loadTs('src/lib/agendaRegles.ts')
const J = 864e5, maintenant = new Date(2027, 0, 10, 12).getTime()
const rdv = (titre, j, h = 18, plus = {}) => ({ cle: titre, titre, debut: new Date(2027, 0, j, h).getTime(), fin: new Date(2027, 0, j, h + 1).getTime(), journee: false, ...plus })
const jour = (titre, j) => rdv(titre, j, 0, { journee: true, fin: new Date(2027, 0, j + 1).getTime() })
const chez = (id, qui, r, plus = {}) => ({ id, created_by: qui, visibilite: 'famille', visible_par: [], ...A.versEvenement(r), ...plus })
/** Une lecture sur le téléphone de `moi`. */
const lire = (lus, suivis, events, moi = 'papa', quand = maintenant) => A.comparer(lus, suivis, A.datesSynchronisables(events, suivis, moi, { visibilite: 'famille', visible_par: [] }), quand, A.datesDesProches(events, moi))

test('le même calendrier chez les deux parents : chaque rendez-vous n’arrive qu’une fois', () => {
  const reunion = rdv('Réunion école', 20, 18, { lieu: 'École Jules Ferry' }), ferie = jour('Lundi férié', 18), judo = rdv('Judo', 13, 17, { repete: 'semaine' })
  const maison = [chez('1', 'maman', reunion), chez('2', 'maman', ferie), chez('3', 'maman', judo)]
  const r = lire([reunion, ferie, judo], {}, maison)
  assert.deepEqual(r.ajouter, [])
  assert.deepEqual(Object.values(r.suite).map((s) => [s.id, s.chez]), [[null, '1'], [null, '2'], [null, '3']])
  // les lectures suivantes ne font rien non plus
  const encore = lire([reunion, ferie, judo], r.suite, maison)
  assert.deepEqual([encore.ajouter, encore.changer, encore.retirer], [[], [], []])
})

test('à moi, à une autre heure, ailleurs, ou caché : ce n’est pas le même rendez-vous', () => {
  const dentiste = rdv('Dentiste', 20, 14, { lieu: 'Rue des Lilas' })
  for (const [quoi, e] of [
    ['autre heure', chez('1', 'maman', rdv('Dentiste', 20, 9, { lieu: 'Rue des Lilas' }))],
    ['autre endroit', chez('1', 'maman', { ...dentiste, lieu: 'Centre médical' })],
    ['autre rythme', chez('1', 'maman', { ...dentiste, repete: 'mois' })],
    ['privé', chez('1', 'maman', dentiste, { visibilite: 'prive' })],
    ['pour quelques-uns', chez('1', 'maman', dentiste, { visibilite: 'selection', visible_par: ['papa'] })],
  ]) assert.equal(lire([dentiste], {}, [e]).ajouter.length, 1, quoi)
})

test('déplacé là-bas : on laisse deux jours à l’iPhone du proche, puis on l’apporte soi-même', () => {
  const avant = rdv('Réunion école', 20), apres = { ...rdv('Réunion école', 21), cle: avant.cle }
  const suivis = { [avant.cle]: { id: null, trace: A.trace(avant), chez: '1' } }
  const un = lire([apres], suivis, [chez('1', 'maman', avant)])
  assert.deepEqual(un.ajouter, [], 'le sien n’a pas encore suivi')
  assert.equal(un.suite[avant.cle].depuis, maintenant)
  // il a suivi : c'est toujours le sien
  const deux = lire([apres], un.suite, [chez('1', 'maman', apres)], 'papa', maintenant + J)
  assert.deepEqual([deux.ajouter, deux.suite[avant.cle]], [[], { id: null, trace: A.trace(apres), chez: '1' }])
  // il ne suit plus ce calendrier : la nouvelle date ne se perd pas
  const trois = lire([apres], un.suite, [chez('1', 'maman', avant)], 'papa', maintenant + 3 * J)
  assert.deepEqual(trois.ajouter.map((r) => r.debut), [apres.debut])
})

test('supprimé dans Nidoo : il ne revient pas par l’autre téléphone', () => {
  const r = rdv('Réunion école', 20), suivis = { [r.cle]: { id: null, trace: A.trace(r), chez: '1' } }
  assert.deepEqual(lire([r], suivis, []).ajouter, [])
  const bouge = { ...rdv('Réunion école', 21), cle: r.cle }
  assert.deepEqual(lire([bouge], suivis, []).ajouter, [])
})

test('un nom de plus de soixante lettres se reconnaît : l’appli fermée en route ne le remet pas', () => {
  const long = rdv('Réunion de rentrée avec la maîtresse de Tom, salle polyvalente du bâtiment B', 20)
  assert.ok(long.titre.length > 60)
  const r = lire([long], {}, [chez('7', 'papa', long)])
  assert.deepEqual([r.ajouter, r.suite[long.cle].id], [[], '7'])
})
