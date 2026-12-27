import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

// Elisa, 27 déc. : les parties de l'appli se parlent (les allergies et Siri, le plat et les courses, la garde et les repas, le
// rythme des courses).
const T = await loadTs('src/lib/tablee.ts')
const R = await loadTs('src/lib/rythmeCourses.ts')
const C = await loadTs('src/lib/cuisine.ts', { sansReact: true })
const M = await loadTs('src/lib/menus.ts', { sansReact: true })
const S = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
const Rec = await loadTs('src/lib/recettes.ts')

// ───── La garde et les repas ─────
// une semaine sur deux, on change le vendredi à 18 h : « a » à partir du vendredi 1er janvier 2027
const lien = (plus = {}) => ({
  id: 'd1', lien: 'l', cote: 'a', decide: true, partage: 'prive', cree: '', enfant: 'noe', moi: 'Maman', autre: 'Papa', fiche: { prenom: 'Noé', avatar: '', color: '' }, relie: true, demandes: [], agenda: null,
  rythme: { modele: 'semaine', cycle: 'aaaaaaabbbbbbb', ref: '2027-01-01', heure: '18:00', lieu: 'maison', vacances: 'rythme', premiere: 'a', annee: 2026 }, vacances: [], echanges: [], ...plus,
})
const G = await loadTs('src/lib/garde.ts')
const g = (x) => ({ rythme: x.rythme, vacances: x.vacances, echanges: x.echanges })
const membres = [{ id: 'e', age: 0 }, { id: 'k', age: 0 }, { id: 'noe', age: 2 }]

test('à table : avant ou après le changement de maison du jour', () => {
  const x = lien(), change = Array.from({ length: 21 }, (_, i) => G.plus('2027-01-02', i)).find((j) => G.nuit(g(x), j) !== G.nuit(g(x), G.plus(j, -1)))
  const veille = G.nuit(g(x), G.plus(change, -1)), soir = G.nuit(g(x), change)
  assert.notEqual(veille, soir)
  assert.equal(T.coteAuRepas(g(x), { jour: change, repas: 'midi' }), veille, 'le midi, il est encore là où il a dormi')
  assert.equal(T.coteAuRepas(g(x), { jour: change, repas: 'soir' }), soir, 'le soir, il a changé de maison')
  // un changement à 20 h : il dîne encore dans la première maison
  const tard = lien({ rythme: { ...x.rythme, heure: '20:00' } })
  assert.equal(T.coteAuRepas(g(tard), { jour: change, repas: 'soir' }), veille)
})

test('absent seulement chez l’autre, et des deux côtés du lien', () => {
  const x = lien()
  for (let i = 0; i < 28; i++) for (const repas of ['midi', 'soir']) {
    const c = { jour: G.plus('2027-01-01', i), repas }, la = T.coteAuRepas(g(x), c)
    assert.equal(T.absentsAu([x], c, membres).length, la === 'a' ? 0 : 1)
    assert.equal(T.absentsAu([{ ...x, cote: 'b' }], c, membres).length, la === 'b' ? 0 : 1)
  }
  // un enfant qui n'est plus dans la maison, un planning pas encore écrit : personne ne manque
  const c = { jour: '2027-01-12', repas: 'soir' }
  assert.deepEqual(T.absentsAu([lien({ enfant: null }), lien({ enfant: 'parti' }), lien({ rythme: null })], c, membres), [])
})

test('la place qu’on enlève : celle de son âge, jamais celle d’un adulte pour un enfant', () => {
  assert.deepEqual(T.agesSans([0, 0, 2], [{ age: 2 }], 2), [0, 0])
  assert.deepEqual(T.agesSans([0, 0, 3], [{ age: 2 }], 2), [0, 0], 'compté comme tout-petit dans les préférences')
  assert.deepEqual(T.agesSans([0, 0], [{ age: 2 }], 2), [0, 0], 'pas compté dans les préférences : rien à enlever')
  assert.deepEqual(T.agesSans([0, 0, 0], [{ age: 1 }], 3), [0, 0], 'l’ado est compté avec les adultes')
  assert.deepEqual(T.agesSans([0, 0], [{ age: 1 }], 3), [0, 0], 'deux adultes notés, l’ado n’y était pas')
  assert.deepEqual(T.agesSans([0, 1, 2, 2], [{ age: 2 }, { age: 1 }], 2), [0, 2])
  assert.deepEqual(T.agesSans([0], [{ age: 0 }], 1), [0], 'toujours quelqu’un à table')
})

test('les parts et les courses suivent ceux qui sont là', () => {
  const plat = (jour) => ({ id: jour, family_id: 'f', jour, repas: 'soir', recette: 'Q02', titre: null, ordre: 0, portions: null, batch: false, added_by: null })
  const ages = (c) => (c.jour === '2026-12-28' ? [0, 0] : [0, 0, 2])
  assert.equal(M.nombreAuRepas([], { jour: '2026-12-28', repas: 'soir' }, ages), 2)
  assert.equal(M.nombreAuRepas([], { jour: '2026-12-29', repas: 'soir' }, ages), 3)
  const g = (j) => parseInt(M.coursesDeLaSemaine([plat(j)], ages).find((l) => l.nom === 'Lardons').besoin)
  assert.ok(g('2026-12-28') < g('2026-12-29'))
  assert.deepEqual(M.coursesDeLaSemaine([plat('2026-12-28')], ages), M.coursesDeLaSemaine([plat('2026-12-28')], [0, 0]))
})

// ───── Le rythme des courses ─────
const achat = (title, jour, done = true) => ({ kind: 'course', title, done, created_at: `${jour}T10:00:00+01:00` })
test('trois achats au même rythme : une habitude', () => {
  assert.deepEqual(R.rythmeDe(['2026-12-01', '2026-12-09', '2026-12-17']), { tous: 8, dernier: '2026-12-17' })
  assert.deepEqual(R.rythmeDe(['2026-12-01', '2026-12-07', '2026-12-16', '2026-12-23']), { tous: 7, dernier: '2026-12-23' })
  assert.equal(R.rythmeDe(['2026-12-01', '2026-12-09']), null, 'deux achats ne disent rien')
  assert.equal(R.rythmeDe(['2026-12-01', '2026-12-04', '2026-12-24']), null, 'trop irrégulier')
  assert.equal(R.rythmeDe(['2026-12-01', '2026-12-02', '2026-12-03']), null, 'trois jours de suite : les mêmes courses')
  assert.equal(R.rythmeDe(['2026-06-01', '2026-09-01', '2026-12-01']), null, 'trop rare pour une habitude')
})
test('on apprend des courses cochées, même effacées ensuite', () => {
  let l = R.apprendre({}, [achat('Lait · 2', '2026-12-01'), achat('lait', '2026-12-09'), achat('Beurre', '2026-12-09', false), { ...achat('Lait', '2026-12-02'), kind: 'tache' }, achat('Légumes', '2026-12-09')])
  assert.deepEqual(Object.values(l).map((x) => x.jours), [['2026-12-01', '2026-12-09']])
  l = R.apprendre(l, [achat('Lait', '2026-12-17')])
  assert.equal(JSON.stringify(R.apprendre(l, [achat('Lait', '2026-12-17')])), JSON.stringify(l), 'la même course ne compte qu’une fois')
  const [r] = R.reprises(l)
  assert.deepEqual([r.nom, r.tous, r.des], ['Lait', 8, '2026-12-24'])
})
test('au bon moment, une seule, jamais ce qui est déjà dans la liste', () => {
  const l = R.reprises(R.apprendre({}, ['2026-12-01', '2026-12-09', '2026-12-17'].flatMap((j) => [achat('Lait', j), achat('Œufs', G.plus(j, 1))])))
  assert.equal(R.aProposer(l, '2026-12-23', []), null, 'trop tôt')
  assert.equal(R.aProposer(l, '2026-12-25', []).nom, 'Lait')
  assert.equal(R.aProposer(l, '2026-12-25', ['Lait demi-écrémé', 'Pain']).nom, 'Œufs')
  assert.equal(R.aProposer(l, '2026-12-25', ['Lait', 'Œufs']), null)
  assert.equal(R.aProposer(l, '2027-02-20', []), null, 'l’habitude est passée : on n’insiste pas')
})
test('« pas maintenant » : quelques jours, et deux fois, jusqu’au prochain achat', () => {
  const appris = R.apprendre({}, ['2026-12-01', '2026-12-09', '2026-12-17'].map((j) => achat('Lait', j))), [r] = R.reprises(appris)
  const un = R.remettre({}, r, '2026-12-25')
  assert.equal(R.aProposer(R.reprises(appris, un), '2026-12-26', []), null)
  assert.equal(R.aProposer(R.reprises(appris, un), '2026-12-28', []).nom, 'Lait')
  const deux = R.remettre(un, r, '2026-12-28')
  assert.deepEqual(R.reprises(appris, deux), [])
  assert.equal(R.reprises(R.apprendre(appris, [achat('Lait', '2026-12-29')]), deux).length, 1, 'racheté : ça repart')
})
test('dire le rythme', () => {
  assert.deepEqual([7, 8, 14, 30].map(R.direRythme), ['chaque semaine', 'tous les 8 jours', 'toutes les deux semaines', 'chaque mois'])
})

// ───── Siri ─────
const le = '2026-12-27T10:00:00+01:00'
const ctx = { moi: 'e', membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'noe', nom: 'Noé' }], personnes: 3, ages: [0, 0, 2] }
const siri = (texte, c = {}, d = {}) => S.lireSiri({ genre: 'repas', texte, le, demander: true, dialogue: true, peut: true, ...d }, { ...ctx, ...c })

test('Siri demande avant de mettre un plat avec une allergie de la maison', () => {
  const r = siri('carbonara demain soir pour 3', { allergies: ['oeufs'] })
  assert.match(r.confirmer, /Attention, allergie à la maison : œufs\. Je mets quand même ce plat au menu \?$/)
  assert.match(r.detail, /Allergie : œufs/)
  assert.doesNotMatch(r.dit, /llergie/, 'dit une fois, avant')
  assert.equal(siri('carbonara demain soir pour 3', { allergies: ['arachides'] }).confirmer, undefined)
  assert.equal(siri('carbonara demain soir pour 3').confirmer, undefined)
  // une appli d'avant, ou la phrase libre de Siri : ils ne savent pas demander, ils le disent
  const avant = siri('carbonara demain soir pour 3', { allergies: ['oeufs'] }, { dialogue: undefined })
  assert.equal(avant.confirmer, undefined)
  assert.match(avant.dit, /Attention, allergie à la maison : œufs\.$/)
  assert.match(avant.court, /œufs/)
})
test('Siri ne dit jamais de qui est l’allergie, ni où est un enfant', () => {
  const r = siri('carbonara demain soir', { allergies: ['oeufs'], tablee: { '2026-12-28|soir': [0, 0] }, planPrive: true })
  const fini = siri('carbonara demain soir', { allergies: ['oeufs'], tablee: { '2026-12-28|soir': [0, 0] }, planPrive: true }, { combien: '2' })
  for (const x of [r, fini]) assert.doesNotMatch(JSON.stringify(x), /Noé|Papa/)
})
test('un plat sans recette : l’allergie se lit dans son nom', () => {
  const a = (t, ...l) => C.allergiesDuPlat(null, t, l)
  assert.deepEqual(a('Gratin de crevettes', 'crustaces', 'lait'), ['crustaces'])
  assert.deepEqual(a('Poulet sauce cacahuète', 'arachides', 'coque'), ['arachides'])
  assert.deepEqual(a('Curry à la noix de coco', 'coque'), [])
  assert.deepEqual(a('Curry noix de coco et amandes', 'coque'), ['coque'])
  assert.deepEqual(a('Salade de kiwis', 'libre:Kiwi'), ['libre:Kiwi'])
  assert.deepEqual(a('Resto', 'crustaces', 'lait'), [])
})
test('toutes les recettes : Siri prévient exactement comme l’appli', () => {
  const tout = C.ALLERGENES.map((x) => x.key), prefs = { ...C.PREFS_DEFAUT, allergies: tout }
  let n = 0
  for (const r of Rec.LES_RECETTES) { assert.deepEqual(C.allergiesDuPlat(r, r.nom, tout), C.conflitsDe(r, prefs).allergies, r.nom); n++ }
  assert.ok(n > 100)
})
test('les courses du plat : ce qui n’est pas dans la liste, aux bonnes quantités, et jamais « il manque »', () => {
  const r = siri('carbonara demain soir pour 3', { courses: [{ id: '1', titre: 'Parmesan · 1' }] })
  assert.match(r.suite.question, /^Je mets aussi dans les courses : .+ \?$/)
  assert.ok(r.suite.lignes.length > 0 && r.suite.lignes.every((l) => l.genre === 'course' && !/parmesan/i.test(l.titre)))
  assert.doesNotMatch(JSON.stringify(r), /manque[^":]/)
  const tout = r.suite.lignes.map((l, i) => ({ id: String(i), titre: l.titre }))
  assert.equal(siri('carbonara demain soir pour 3', { courses: [...tout, { id: 'p', titre: 'Parmesan' }] }).suite, undefined, 'tout y est déjà : pas de question')
  assert.equal(siri('gratin du chef demain soir pour 3').suite, undefined, 'pas de recette : rien à proposer')
  assert.equal(siri('carbonara demain soir').suite, undefined, 'pas avant de savoir pour combien')
  // la liste est la même que celle de l'écran
  const ecran = M.coursesDeLaSemaine([{ id: 'x', family_id: '', jour: '2026-12-28', repas: 'soir', recette: 'Q02', titre: null, ordre: 0, portions: 3, batch: false, added_by: null }], [0, 0, 2]).filter((l) => l.coche && !l.placard)
  assert.equal(siri('carbonara demain soir pour 3').suite.lignes.length, ecran.length)
})
test('Siri compte ceux qui sont là', () => {
  const t = { tablee: { '2026-12-28|soir': [0, 0] } }
  assert.equal(siri('carbonara demain soir', t).question, 'Pour combien de personnes ? Demain soir, c’est 2.')
  assert.equal(siri('carbonara demain midi', t).question, 'Pour combien de personnes ? D’habitude, c’est 3.')
  // comme ce jour-là : rien d'écrit, le plat suivra le planning ; un planning privé : le nombre s'écrit, les autres le croiraient pour 3
  assert.equal(siri('carbonara demain soir', t, { combien: '2' }).lignes[0].portions, undefined)
  assert.equal(siri('carbonara demain soir', { ...t, planPrive: true }, { combien: '2' }).lignes[0].portions, 2)
  assert.equal(siri('carbonara demain soir', { ...t, planPrive: true }, { combien: 'comme d’habitude' }).lignes[0].portions, 2)
  assert.equal(siri('carbonara demain soir', t, { combien: '5' }).lignes[0].portions, 5)
  // la phrase libre de Siri ne demande rien : elle dit le nombre du jour, sans l'écrire
  const libre = siri('carbonara demain soir', { ...t, planPrive: true }, { demander: false, dialogue: undefined })
  assert.match(libre.detail, /2 personnes/)
  assert.equal(libre.lignes[0].portions, undefined)
})
test('« Et avec ça ? Lait, comme d’habitude ? »', () => {
  const reprises = [{ k: 'lait', nom: 'Lait', tous: 8, dernier: '2026-12-18', des: '2026-12-25', fin: '2027-01-06' }]
  const course = (t, c = {}, d = {}) => siri(t, { reprises, ...c }, { genre: 'course', ...d })
  assert.equal(course('une mangue').suite.question, 'Lait, comme d’habitude ?')
  assert.match(course('une mangue').suite.lignes[0].titre, /^Lait/)
  assert.equal(course('une mangue et du lait').suite, undefined)
  assert.equal(course('une mangue', { courses: [{ id: '1', titre: 'Lait · 2' }] }).suite, undefined)
  assert.equal(course('une mangue', {}, { le: '2026-12-20T10:00:00+01:00' }).suite, undefined, 'trop tôt')
  assert.equal(course('une mangue', {}, { dialogue: undefined }).suite, undefined)
})
